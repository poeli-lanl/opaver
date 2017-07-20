# Omics Pathway Viewer

Omics Pathway Viewer is a web-based tool to integrate transcriptomics and proteomics data in to KEGG maps. KO annotation is provided in transcriptomics tsv file. Bioconductor Pathview is used to visualize both expression level on corresponding KEGG maps.

Dependency:

R Bioconductor Pathview - http://www.bioconductor.org/packages/release/bioc/html/pathview.html

To install Pathview, start R and enter:

```R
## try http:// if https:// URLs are not supported
source("https://bioconductor.org/biocLite.R")
biocLite("pathview")
```

Usage:

```bash
scripts/omics_pathway_viewer.pl \
	-a Phototropin_3_Samples_Mutant_A4_117vs116.txt \
	-t Phototropin_transcriptomics.txt \
	-o output \
	-k ko_info.json \
	-y pathway_info.json

scripts/omics_pathway_viewer_Pathview.R \
	--pwy=exp_pathway.txt \
	--exp=exp_gene.txt \
	--outdir=output
```