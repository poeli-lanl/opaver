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


class KeggInfoRecord(object):
    """
    parsing kegg info from KEGG info file
    """

    def __init__(self):
        self.df = pd.DataFrame()

    def add_record(self, file):
        logger.info(f"parsing {file}...")

        if os.stat(file).st_size == 0:
            logger.warn(f"Skipped empty file: {file}...")
            return

        def string_to_dict(s):
            d = {}
            for text in s:
                key, vals = text.split(': ')
                d[key] = vals.split()
            return d

        # parse record to df
        df = pd.read_fwf(file, widths=[12, 500], comment="///")
        # get record type
        *k, ent_id, ent_type = df.columns[1].split()

        df.columns = ['HEADER', 'TEXT']
        df['HEADER'] = df['HEADER'].fillna(method='ffill')
        df['TEXT'] = df['TEXT'].astype(str).apply(lambda x: " ".join(x.split()))
        df = df.groupby(['HEADER'])['TEXT'].apply(
            lambda x: '%NEWLINE%'.join(x)).reset_index()
        df = df.set_index(['HEADER'])
        df = df.T

        if 'PATHWAY' in df:
            df['PATHWAY'] = df['PATHWAY'].str.findall("\d{5}")
        if 'DBLINKS' in df:
            df['DBLINKS'] = df['DBLINKS'].str.split(
                '%NEWLINE%').apply(string_to_dict)
        if 'GENES' in df:
            df['GENES'] = df['GENES'].str.replace('[\(\)]',' ')
            df['GENES'] = df['GENES'].str.split('%NEWLINE%').apply(string_to_dict)
        if 'ENZYME' in df:
            df['ENZYME'] = df['ENZYME'].str.split()
        if 'REACTION' in df:
            df['REACTION'] = df['REACTION'].str.split() 

        df['ENTRY_ID'] = ent_id
        df['ENTRY_TYPE'] = ent_type

        # find all string columns and convert the string with new lines to a list
        for col in df.columns:
            if isinstance(df[col][0], str):
                df[col] = df[col].str.split('%NEWLINE%')

        self.df = self.df.append(df, sort=False)

    def to_json(self, outfile, **kwargs):
        self.df.to_json(outfile, orient='records', **kwargs)

    def to_dict(self, **kwargs):
        return self.df.to_dict('records', **kwargs)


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

    # KO
    ko_json = KeggInfoRecord()

    dir_path = "kegg_raw/kegg_info_ko"
    for filename in os.listdir(dir_path):
        ko_json.add_record(f"{dir_path}/{filename}")
    
    outfile = "KEGG_ko_json.json.gz"
    logger.info(f"Writting {outfile}")
    ko_json.to_json(outfile, compression='gzip')

    test = ko_json.to_dict()
    print(json.dumps(test, indent=4))

    del ko_json

    # # EC
    # ec_json = KeggInfoRecord()

    # dir_path = "kegg_raw/kegg_info_ec"
    # for filename in os.listdir(dir_path):
    #     ec_json.add_record(f"{dir_path}/{filename}")
    
    # outfile = "KEGG_ec_json.json.gz"
    # logger.info(f"Writting {outfile}")
    # ec_json.to_dict(outfile, compression='gzip')
    # del ec_json


    # # CPD
    # cpd_json = KeggInfoRecord()

    # dir_path = "kegg_raw/kegg_info_cpd"
    # for filename in os.listdir(dir_path):
    #     cpd_json.add_record(f"{dir_path}/{filename}")
    
    # outfile = "KEGG_cpd_json.json.gz"
    # logger.info(f"Writting {outfile}")
    # cpd_json.to_dict(outfile, compression='gzip')
    # del cpd_json