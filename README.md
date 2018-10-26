# Omics Pathway Viewer

Omics Pathway Viewer is a web-based tool to integrate transcriptomics and proteomics data in to KEGG maps. KO annotation is provided in transcriptomics tsv file. Bioconductor Pathview is used to visualize both expression level on corresponding KEGG maps.

![opaver_autoplay] (https://gitlab.com/poeli/omics-pathway-viewer/raw/master/opaver_web/images/opaver_autoplay.gif)
![opaver_features] (https://gitlab.com/poeli/omics-pathway-viewer/raw/master/opaver_web/images/opaver_features.gif)

### Quick Example

The dataset for above animations is provided and pre-processed. Simply follow the command below after you download OPaver repo:

```bash
tar -xzf test/metabolic_multi_timepoints.tar.gz -C test/
cd opaver_web
python -m http.server 8000 &
open "http://localhost:8000/pathway.html?data=metabolic_multi_timepoints&tp=output_4wk"
```

### Dependency

R Bioconductor Pathview - http://www.bioconductor.org/packages/release/bioc/html/pathview.html

To install Pathview, start R and enter:

```R
## try http:// if https:// URLs are not supported
source("https://bioconductor.org/biocLite.R")
biocLite("pathview")
```

### Usage

```bash
OPaver (Omics Pathway Viewer is a web-based viewer to omics data to KEGG maps.

Version: v0.3.1

opaver.pl [OPTIONS] -a <PROT> -t <TRAN> -m <META>
	--prot|a              proteomic expression data in TSV format
	--tran|t              transcriptomic expression data in TSV format
	--meta|m              metabolic expression data in TSV format

[OPTIONS]
	--prot_pv_cutoff|ap   pvalue cutoff, default is 0.05
	--tran_pv_cutoff|tp   pvalue cutoff, default is 0.05
	--meta_pv_cutoff|mp   pvalue cutoff, default is 0.05
	--outdir|o
	--prefix|p
	--koinfojson|k
	--pwyinfojson|y
```

```bash
opaver.r --wd <DIR> [OPTIONS]
      --wd=<DIR>     working directory (default: .)

[OPTIONS]
      --pwy=<PATH>   path of exp_pathway.txt
      --exp=<PATH>   path of exp_gene.txt
      --cpd=<PATH>   path of exp_cpd.txt
      --help         print this help
 
Example:
	  ./opaver.r --wd=output
```

### Input Expression Data

The expression data must be a **TAB delimited plain text file (TSV)** in following format:

| Column | Name | Required | Description                                                                              |
|--------|------|----------|------------------------------------------------------------------------------------------| 
| 1      | NAME | Yes      | Gene symbol, locus, compound name or any other names                                     | 
| 2      | KO   | Yes      | kegg orthology number; allows multiple KO numbers separated by comma, space or semicolon | 
| 3      | FC   | No       | Fold change (FC) or logFC                                                                |
| 4      | PVAL | No       | P-Value                                                                                  |

The file can have more than 4 columns but only the first 4 columns will be processed for now.

### Example for a 3 time points dataset

Change directory to the example dir: 

```
cd test/metabolic_multi_timepoints/
```

Create output directories for 3 time points:

```bash
mkdir output_4wk output_6wk output_8wk
```

Create `settings.json` using your favorite text editor:

```text
{
   1 : {
      "name" : "4wk",
      "desc" : "FC_WC_4wk_S",
      "dir" : "output_4wk"
   },
   2 : {
      "name" : "6wk",
      "desc" : "FC_WC_6wk_S",
      "dir" : "output_6wk"
   },
   3 : {
      "name" : "8wk",
      "desc" : "FC_WC_8wk_S",
      "dir" : "output_8wk"
   }
}
```

Run following commands or simplely `sh run.sh`:

```
# Run opaver.pl to gather KEGG info and expression info of time point 4wk
../../scripts/opaver.pl -a FC_WC_4wk_S_Pro.txt -t FC_WC_4wk_S_Tran.txt -m FC_PrimaryMetabolites_stem_4wk.txt --outdir output_4wk

# Copy KEGG map information to other time points. This step is optional but recommended. It will save a lot of time querying KEGG over internet.
cp output_4wk/info_*.json output_6wk
cp output_4wk/info_*.json output_8wk

# Process 6wk and 8wk
../../scripts/opaver.pl -a FC_WC_6wk_S_Pro.txt -t FC_WC_6wk_S_Tran.txt -m FC_PrimaryMetabolites_stem_6wk.txt --outdir output_6wk
../../scripts/opaver.pl -a FC_WC_8wk_S_Pro.txt -t FC_WC_8wk_S_Tran.txt -m FC_PrimaryMetabolites_stem_8wk.txt --outdir output_8wk

# Run opaver.r to generate color coded KEGG map
../../scripts/opaver.r --wd=output_4wk
../../scripts/opaver.r --wd=output_6wk
../../scripts/opaver.r --wd=output_8wk

# link output to the viewer's data directory
cd ../../opaver_web/data/
ln -s ../../test/metabolic_multi_timepoints .
```

Open viewer with default browser in MacOS:

```
cd ../

# If Python version returned above is 3.X
python -m http.server 8000 &
# If Python version returned above is 2.X
python -m SimpleHTTPServer 8000 &

open "http://localhost:8000/pathway.html?data=metabolic_multi_timepoints&tp=output_6wk"
```

### Future Works

1. Additional ID types that are supported by Pathview can be added (gene ID, symbol, locus...etc). Currently, identifier is limited to KO# because the KEGG ortholog pathway is being used.
2. Support EC number. EC# comes with most of the gene annotation but Pathview can not take EC# as gene identifier.
3. One of the solution is to be Pathview free. Enzyme/compound can be color coded using Javascript.
4. Better way to handle multiple datasets. Input tsv file can use the format like NAME / ID (ko, ec...etc) / Exp timepoint1 / Exp timepoint2 / Exp timepoint3...etc. Field names can be used as gene type and time points' names.
