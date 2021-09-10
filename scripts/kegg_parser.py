#!/usr/bin/env python3
import numpy as np
import pandas as pd
import logging
import sqlite3
import re
import sys
import os
import json
import logging


class DbAccess():
    """
    access sqlite3 db
    """

    def __init__(self, db):
        self.db = db
        self.conn = None
        self.c = None

    def init_db(self, overwrite=False):
        if os.path.exists(self.db) and overwrite:
            os.remove(self.db)

        try:
            self.conn = sqlite3.connect(self.db)
            self.c = self.conn.cursor()

            self.c.execute("""
            CREATE TABLE IF NOT EXISTS kegg_pathway(
            ID         CHAR(5)     NOT NULL,
            NAME       CHAR(200)   NOT NULL,
            PRIMARY KEY (ID)
            );
            """)

            self.c.execute("""
            CREATE TABLE IF NOT EXISTS ec_info(
            ID        CHAR(20)    NOT NULL, /* ec id */
            NAME      CHAR(30)    NULL, /* ec name */
            CLASS     CHAR(30)    NULL, /* ec class */
            COMMENT   CHAR(200)   NULL,
            PATHWAY   CHAR(200)   NULL,
            PRIMARY KEY (ID)
            );
            """)

            self.c.execute("""
            CREATE TABLE IF NOT EXISTS ko_info(
            ID        CHAR(6)     NOT NULL, /* ko id */
            NAME      CHAR(100)   NULL, /* ko name */
            DEF       CHAR(200)   NULL, /* ko definition */
            PATHWAY   CHAR(200)   NULL,
            PRIMARY KEY (ID)
            );
            """)

            self.c.execute("""
            CREATE TABLE IF NOT EXISTS c_info(
            ID        CHAR(6)    NOT NULL, /* Compound id */
            NAME      CHAR(100)   NULL, /* Compound name */
            FORMULA   CHAR(100)   NULL,
            PATHWAY   CHAR(200)   NULL,
            PRIMARY KEY (ID)
            );
            """)

        except sqlite3.Error as e:
            logger.error("Database error: %s" % e)
        except Exception as e:
            logger.error("Exception in _query: %s" % e)

    def init_org_genes_table(self, tablename):
        self.c.execute(f"""
        CREATE TABLE IF NOT EXISTS '{tablename}'(
        ID        CHAR(20)   NOT NULL, /* EC# */
        ORG       CHAR(10)   NULL, /* ORG letters */
        GENE      CHAR(20)   NULL, /* GENE symbol */
        PRIMARY KEY (ID, ORG, GENE)
        );
        """)

        return True


    def init_dblink_table(self, tablename):
        self.c.execute(f"""
        CREATE TABLE IF NOT EXISTS '{tablename}'(
        ID       CHAR(20)   NOT NULL, /* C# */
        DB       CHAR(10)   NULL, /* Other DB */
        CID      CHAR(20)   NULL, /* corresponding ID */
        PRIMARY KEY (ID, DB, CID)
        );
        """)

        return True


    def close_db(self):
        self.conn.commit()
        self.conn.close()


class KeggInfoRecord(DbAccess):
    """
    parsing kegg info from KEGG info file
    """

    def __init__(self, db):
        DbAccess.__init__(self, db)
        self.df = pd.DataFrame()
        self.init_db()

    def add_record(self, file):
        logger.info(f"parsing {file} ({len(self.df)})")

        if os.stat(file).st_size == 0:
            logger.warn(f"Skipped empty file: {file}")
            return

        def string_to_dict(s):
            d = {}
            for text in s:
                text = text.strip()
                key, vals = text.split(': ')
                d[key] = vals.split()
            return d

        # parse record to df
        df = pd.read_fwf(file, widths=[12, 10000], comment="///")   # previous width for second column (i.e., 500) was cutting off some entries in cases where many genes IDs mapped to the same KO ID
        # get record type
        if 'Global' or 'Drug' in df.columns[1]:
            ent_id, *k, ent_type = df.columns[1].split()
        else:
            *k, ent_id, ent_type = df.columns[1].split()

        df.columns = ['HEADER', 'TEXT']
        df['HEADER'] = df['HEADER'].fillna(method='ffill')
        df['TEXT'] = df['TEXT'].astype(str).apply(
            lambda x: " ".join(x.split()))
        df = df.groupby(['HEADER'])['TEXT'].apply(
            lambda x: '          '.join(x)).reset_index()
        df = df.set_index(['HEADER'])
        df = df.T.reset_index()

        if 'PATHWAY' in df:
            df['PATHWAY'] = df['PATHWAY'].str.findall("\d{5}")
        if 'DBLINKS' in df:
            df['DBLINKS'] = df['DBLINKS'].str.split(
                '          ').apply(string_to_dict)
        if 'GENES' in df:
            df['GENES'] = df['GENES'].str.replace('[\(\)]', ' ')
            df['GENES'] = df['GENES'].str.split(
                '          ').apply(string_to_dict)
        if 'ENZYME' in df:
            df['ENZYME'] = df['ENZYME'].str.split()
        if 'REACTION' in df:
            df['REACTION'] = df['REACTION'].str.split()

        # find all string columns and convert the string with new lines to a list
        for col in df.columns:
            if isinstance(df[col][0], str):
                df[col] = df[col].str.split('          ')

        # add ENTRY id and type
        df['ENTRY_ID'] = ent_id
        df['ENTRY_TYPE'] = ent_type

        df['ID'] = ent_id
        df = df.set_index(['ID'])

        self.df = self.df.append(df, sort=False)

    def to_json(self, outfile, **kwargs):
        self.df.to_json(outfile, orient='records', **kwargs)

    def to_dict(self, **kwargs):
        return self.df.to_dict('records', **kwargs)

    def prepare_values(self, df, col, db_prefix):
        """prepare_values
        param:df: pandas.df
        param:col: column name

        return: np.array of list of tuples
        """
        def _row_values(row, col):
            d = row[col]
            id = row['ENTRY_ID']
            return [(id, x, y) for x in d for y in d[x]]

        d = {}
        for value_sets in df.apply(_row_values, args=[col], axis=1).values:
            for value_set in value_sets:
                (id, v1, v2) = value_set
                if not f'{db_prefix}_{v1}' in d:
                    d[f'{db_prefix}_{v1}'] = []
                d[f'{db_prefix}_{v1}'].append(value_set)

        return d

    def prepare_genes_tables(self, df, col, db_prefix):
        """prepare_tables
        param:df: pandas.df
        param:col: column name
        return: true
        """
        uniq_orgs = []

        orglists = df.apply(lambda x: list(set(x[col])), axis=1).to_list()
        for orglist in orglists:
            uniq_orgs = list(set(uniq_orgs + orglist))

        for org in uniq_orgs:
            self.init_org_genes_table(f"{db_prefix}_{org}")

        return True

    def prepare_dblinks_tables(self, df, col, db_prefix):
        """prepare_tables
        param:df: pandas.df
        param:col: column name
        return: true
        """
        uniq_dbs = []

        db_lists = df.apply(lambda x: list(set(x[col])), axis=1).to_list()
        for db_list in db_lists:
            uniq_dbs = list(set(uniq_dbs + db_list))

        for db in uniq_dbs:
            self.init_dblink_table(f"{db_prefix}_{db}")

        return True

    def insert_ko_genes(self):
        idx = self.df['GENES'].notnull()
        # prepare table
        self.prepare_genes_tables(self.df[idx], 'GENES', 'ko_genes')
        # prepare values
        table_value_dict = self.prepare_values(
            self.df[idx], 'GENES', 'ko_genes')

        for tablename in table_value_dict:
            sql = f'INSERT OR IGNORE INTO "{tablename}" VALUES (?, ?, ?)'
            self.c.executemany(sql, table_value_dict[tablename])

        # add entries to 'ko_info' table
        for ind,row in self.df.iterrows():
            try:
                pathways = ', '.join([x for x in row['PATHWAY']])
            except TypeError:
                pathways = ''
            try:
                definition = row['DEFINITION'][0]
            except TypeError:
                definition = None
            try:
                name = row['NAME'][0]
            except TypeError:
                name = None
            params = [row['ENTRY_ID'],name,definition,pathways]
            sql = f'INSERT OR IGNORE INTO "ko_info" VALUES (?, ?, ?, ?)'
            self.c.execute(sql, params)

    def insert_ec_genes(self):
        idx = self.df['GENES'].notnull()
        # prepare table
        self.prepare_genes_tables(self.df[idx], 'GENES', 'ec_genes')
        # prepare values
        table_value_dict = self.prepare_values(
            self.df[idx], 'GENES', 'ec_genes')

        for tablename in table_value_dict:
            sql = f'INSERT OR IGNORE INTO "{tablename}" VALUES (?, ?, ?)'
            self.c.executemany(sql, table_value_dict[tablename])

        # add entries to 'ec_info' table
        for _,row in self.df.iterrows():
            try:
                pathways = ', '.join([x for x in row['PATHWAY']])
            except TypeError:
                pathways = ''
            try:
                cmp_class = row['CLASS'][-1]
            except TypeError:
                cmp_class = None
            try:
                comment = row['COMMENT'][0]
            except TypeError:
                comment = None
            params = [row['ENTRY_ID'],row['NAME'][-1],cmp_class,comment,pathways]
            sql = f'INSERT OR IGNORE INTO "ec_info" VALUES (?, ?, ?, ?, ?)'
            self.c.execute(sql, params)

    def insert_cpd_dblinks(self):
        idx = self.df['DBLINKS'].notnull()
        # prepare table
        self.prepare_dblinks_tables(self.df[idx], 'DBLINKS', 'cpd_dblinks')
        # prepare values
        table_value_dict = self.prepare_values(
            self.df[idx], 'DBLINKS', 'cpd_dblinks')
        
        for tablename in table_value_dict:
            sql = f'INSERT OR IGNORE INTO "{tablename}" VALUES (?, ?, ?)'
            self.c.executemany(sql, table_value_dict[tablename])

        # add entries to 'c_info' table
        for _,row in self.df.iterrows():
            try:
                pathways = ', '.join([x for x in row['PATHWAY']])
            except TypeError:
                pathways = ''
            try:
                formula = row['FORMULA'][0]
            except TypeError:
                formula = None
            params = [row['ENTRY_ID'],row['NAME'][-1],formula,pathways]
            sql = 'INSERT OR IGNORE INTO "c_info" VALUES (?, ?, ?, ?)'
            self.c.execute(sql, params)

    def insert_pathways(self):
        for _,row in self.df.iterrows():
            id = row['ENTRY_ID'][3:]
            params = [id,row['NAME'][-1]]
            sql = 'INSERT OR IGNORE INTO "kegg_pathway" VALUES (?, ?)'
            self.c.execute(sql,params)

    def __del__(self):
        self.close_db()


if __name__ == "__main__":
    log_level = logging.INFO
    #log_level = logging.DEBUG

    # get logger
    logger = logging.getLogger(__name__)
    logger.setLevel(log_level)
    handler = logging.StreamHandler(sys.stdout)
    handler.setLevel(log_level)
    formatter = logging.Formatter(
        '%(asctime)s [%(levelname)s] %(message)s', '%H:%M:%S')
    handler.setFormatter(formatter)
    logger.addHandler(handler)

    kegg_db_path = 'kegg_info.db'

    # CPD
    dir_path = "kegg_info/kegg_info_cpd"
    outfile = "KEGG_cpd_info.json.gz"

    cpd_record = KeggInfoRecord(kegg_db_path)

    for filename in os.listdir(dir_path):
        if filename.endswith(".txt"):
            cpd_record.add_record(f"{dir_path}/{filename}")

    logger.info(f"Writting {outfile}")
    cpd_record.to_json(outfile, compression='gzip')

    logger.info(f"Storing db:dblinks")
    cpd_record.insert_cpd_dblinks()

    del cpd_record

    # EC
    dir_path = "kegg_info/kegg_info_ec"
    outfile = "KEGG_ec_info.json.gz"

    ec_record = KeggInfoRecord(kegg_db_path)

    for filename in os.listdir(dir_path):
        if filename.endswith(".txt"):
            ec_record.add_record(f"{dir_path}/{filename}")

    logger.info(f"Writting {outfile}")
    ec_record.to_json(outfile, compression='gzip')

    logger.info(f"Storing db:ec_genes")
    ec_record.insert_ec_genes()

    del ec_record

    # KO
    dir_path = "kegg_info/kegg_info_ko"
    outfile = "KEGG_ko_info.json.gz"

    ko_record = KeggInfoRecord(kegg_db_path)

    for filename in os.listdir(dir_path):
        if filename.endswith(".txt"):
            ko_record.add_record(f"{dir_path}/{filename}")

    logger.info(f"Writting {outfile}")
    ko_record.to_json(outfile, compression='gzip')

    logger.info(f"Storing db:ko_genes")
    ko_record.insert_ko_genes()

    del ko_record

    # Pathway
    dir_path = "kegg_info/kegg_info_pathway"
    outfile = "KEGG_pathway_info.json.gz"

    ko_record = KeggInfoRecord(kegg_db_path)

    for filename in os.listdir(dir_path):
        if filename.endswith(".txt"):
            ko_record.add_record(f"{dir_path}/{filename}")

    logger.info(f"Writting {outfile}")
    ko_record.to_json(outfile, compression='gzip')

    logger.info(f"Storing db:kegg_pathway")
    ko_record.insert_pathways()

    logger.info(f"Done.")
