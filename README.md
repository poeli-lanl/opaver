# OPaver: Omics Pathway Viewer

OPaver is a web-based tool to integrate multiple types (e.g. transcriptomics and proteomics) and time series data to KEGG maps. OPaver is written in Python3 and leveraging Python's http.server module to provide a web-based interface for users. The image below is a preview screenshot for OPaver. A live demo is available at [https://poeli.gitlab.io/opaver-demo](https://poeli.gitlab.io/opaver-demo).

<img src='images/opaver_screenshot.png'/>

-------------------------------------------------------------------
## DEPENDENCY

In order to run OPaver correctly, your system requires to have following dependencies installed correctly.

- Python 3.5+
- Pandas >= 0.23
- xlrd >= 0.9.0 (optional for supporting Excel as input)

-------------------------------------------------------------------
## INSTALLATION

OPaver includes a pre-compiled KEEG file `kegg_info.tar.gz`. Please untar the file before you run OPaver.

```bash
git clone https://gitlab.com/poeli/opaver.git
cd opaver
tar -xzf kegg_info.tar.gz
```

-------------------------------------------------------------------
## EXAMPLE

The `opaver.py` is the main script to process input data and display results in the viewer. The following example will run a dataset that includes gene differential expression data using 2 methods at 3 time points. The data are stored in a excel spreadsheet `FC_WC.xlsx`. OPaver will output results to `test_opaver`. After the process completes, OPaver will start a web-server at the `localhost:5005`  and try to open the result page in your default browser. This dataset is available at the directory `test/test_dataset/`.

```bash
./opaver.py -e test/test_dataset/FC_WC.xlsx -o test_opaver
```

When you have OPaver's output in `test_opaver` directory, you can launch a web-server to display result directly using `--show [DIR]` option:

```bash
./opaver.py -s test_opaver -p 6000
```

-------------------------------------------------------------------
## INPUT FORMAT

The input expression data can be put in `plain text file(s)` or a `Excel spreadsheet`.

The input file must follow the structure below. 
If you have multiple timepoints, separate each timepoint in a CSV/TSV file.
Technically you can input as many methods as you want, but no more than 4 methods are recommended for genes. No more than 2 methods are allowed for compounds due to the space.
You can specify the corresponding names of the time series using `--timepoint` option (e.g. `--timepoint time1 time2 time3`), otherwise the basename of the input files will be used.

| Column | Header      | Required | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
|--------|-----------|----------|----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| 1      | ENTRY     | Yes      | Gene name, locus, compound name or any text make sense to you.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| 2      | ID        | Yes      | ID of the entry; it can be either `KO` (KEGG Orthology) identifier, `EC` (Enzyme Commission) or `CPD` number (KEGG compound number identified by the C number, such as C00047 for L-lysine). Note that you can't use both KO and EC at the same time. Multiple values are acceptable by using `space` as the separator. Automatic conversion of a `Gene symbol` to KO(s) is under testing. The acceptable gene symbol must be listed in "Name" field of any KEGG KO record. For example, "PPOX" and "hemY" will both be converted to K00231 (refer to this [record](https://www.kegg.jp/dbget-bin/www_bget?ko:K00231)). |
| 3      | [method]  | Yes      | The value of the differential expression (DE) for the `method`, usually in log fold change. The `method` can be any name you want to display in OPaver. If multiple methods are provided (in separated columns), an KEGG entry-block will be split into the number of methods the pathway map.                                                                                                                                                     |
| 4      | [method2] | No       | This column is optional for the second method of the DE.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| ...    | ...       | No       | This column is optional for the third method of the DE.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |

OPaver supports excel spreadsheet ending for both .xls and .xlsx formats. The structure above is also required for using Excel spreadsheet as input. Each `tab` represent a time course, and the name of the tab is used as the name of the time series. Examples are provided in the directory `test/test_dataset/`.

-------------------------------------------------------------------
## API

The default display settings can be passed to OPaver's web-server using HTTP GET method as `[parameter]=[value]`.

| Parameter | Value                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
|-----------|------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| data      | The OPaver output directory locates at `public/data/`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| tc        | A 0-based serial number for each timepoint (0,1,2...). The default is `0` for the first timepoint.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| mapid     | A KEGG pathway map ID.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| color     | The color scheme uses to highlight DGE values. OPaver supports any diverging color schemes in d3-scale-chromatic (e.g. `RdYlGn`); add `-r` to the end of the scheme name to reverse the color scale (e.g. `RdYlGn-r`). Examples are: <br/><img src="public/images/RdYlGn.png" width="100" height="20" alt="RdYlGn"/> RdYlGn<br/><img src="public/images/RdYlGn-inverse.png" width="100" height="20" alt="GnYlRd"/> RdYlGn-r <br/><img src="public/images/RdYlBu.png" width="100" height="20" alt="RdYlBu"/> RdYlBu <br/><img src="public/images/RdYlBu-inverse.png" width="100" height="20" alt="BuYlRd"/> RdYlBu-r <br/> The default color scheme is `RdYlGn-r`. For more color schemes, please refer to [d3/d3-scale-chromatic](https://github.com/d3/d3-scale-chromatic). |
| scaleMin  | The DGE smaller than the certain value will be represented using the leftmost color on the scale-bar. The default is `-2`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| scaleMax  | The DGE greater than the certain value will be represented using the rightmost color on the scale-bar. The default is `2`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |

-------------------------------------------------------------------
## USAGE

```bash
usage: ./opaver.py [-h] (-e [FILE [FILE ...]] | -s [OUTDIR])
                   [-t [STR [STR ...]]] [-k [DIR]] [-db [FILE]] [-o PATH]
                   [-p PORT] [-n] [--debug]

Omics Pathway Viewer (OPaver) v0.5.1

optional arguments:
  -h, --help            show this help message and exit
  -e [FILE [FILE ...]], --expression [FILE [FILE ...]]
                        Expression data in plain text or excel format (.xls
                        and .xlsx).
  -s [OUTDIR], --show [OUTDIR]
                        Open OPaver GUI for a OPaver pre-computed dataset.
  -t [STR [STR ...]], --timepoint [STR [STR ...]]
                        Description of the timepoint [default: basenames of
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
  --debug               Debug mode [default: None]
```

-------------------------------------------------------------------
## CONTACT

Please contact Po-E Li (po-e@lanl.gov) for any questions.
