# Omics Pathway Viewer

Omics Pathway Viewer is a web-based tool to integrate multiple types (e.g. transcriptomics and proteomics) and time series data to KEGG maps.

<img src='images/opaver_screenshot.png'>

-------------------------------------------------------------------
## Quick Example

The dataset for above animations is provided and pre-processed. Simply follow the command below after you download OPaver repo:

```bash
./opaver.py -e test/test_ec_dataset/FC_WC.xlsx -o test_opaver
```

-------------------------------------------------------------------
## Dependency

OPaver is written in Python3 and leveraging Python's http.server module to display web contents. In order to run OPaver correctly, your system requires to have following dependencies installed correctly.

- Python 3.5+
- pandas
- xlrd >= 0.9.0 (optional for supporting Excel as input)

-------------------------------------------------------------------
## Usage

```bash
usage: ./opaver.py [-h] (-e [FILE [FILE ...]] | -s [OUTDIR])
                   [-c [STR [STR ...]]] [-k [DIR]] [-db [FILE]] [-o PATH]
                   [-p PORT] [-n]

Omics Pathway Viewer (OPaver) v0.5.1

optional arguments:
  -h, --help            show this help message and exit
  -e [FILE [FILE ...]], --expression [FILE [FILE ...]]
                        Expression data in plain text or excel format (.xls
                        and .xlsx).
  -s [OUTDIR], --show [OUTDIR]
                        Open OPaver GUI for a OPaver pre-computed dataset.
  -t [STR [STR ...]], --timeseries [STR [STR ...]]
                        Description of the timeseries [default: basenames of
                        input files]
  -k [DIR], --kegg [DIR]
                        Pre-downloaded directory of KEGG files [default:
                        kegg_info]
  -db [FILE], --db [FILE]
                        KEGG SQLite3 db [default: kegg_info/kegg_info.db]
  -o PATH, --outdir PATH
                        Output directory [default: ./opaver_output]
  -p PORT, --port PORT  The port for Python http.server [default: 5005
  -n, --noserver        Not automatically start a web server [default: None]
```

-------------------------------------------------------------------
## Input Expression Data

The input expression data can be `plain text files` or a `Excel spreadsheet`.

The plain text files must follow the structure below and be prepared in CSV/TSV format. 
If you have multiple time series, separate each time series in a CSV/TSV file.
Technically you can input as many types as you want, but no more than 4 types are recommended.
You can specify the corresponding names of the time series using `--course` option (e.g. `--course time1 time2 time3`), otherwise the basename of the input files will be used.

| Column | Name  | Required | Description                                                                                                                                   |
|--------|-------|----------|-----------------------------------------------------------------------------------------------------------------------------------------------|
| 1      | GENE  | Yes      | Gene symbol, locus, compound name or any other names                                                                                          |
| 2      | ENTRY | Yes      | Supports KEGG orthology number (KO), Enzyme Commission number (EC) or KEGG compound id (CID). Multiple values can be separated using `space`. |
| 3      | type1 | Yes      | Value of expression difference for `type1`, usually in log fold change. The `type1` can be any name you want to display in OPaver.            |
| 4      | type2 | No       | This column is optional for the second type of expression data.                                                                               |
| ...    | ...   | No       | This column is optional for the third type of expression data.                                                                                |

OPaver supports excel spreadsheet ending for both .xls and .xlsx formats. The structure above is also required for using Excel spreadsheet as input. Each `tab` represent a time course, and the name of the tab is used as the name of the time series.

-------------------------------------------------------------------
## Contact

Please contact Po-E Li (po-e@lanl.gov) for any questions.