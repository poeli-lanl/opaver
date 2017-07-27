# Omics Pathway Viewer - Annotation version

Use OPaver to display genome annotation in KEGG maps.

![opaver_autoplay] (opaver_web/images/OPaver_annotation.gif)

### Quick Example

The dataset for above animations is provided and pre-processed. Simply follow the command below after you download OPaver repo:

```bash
tar -xzf test/B.anthracis.8cpu.output.tar.gz -C test/
cd opaver_web
python -m http.server 8000 &
open "http://localhost:8000/pathway_anno.html?data=B.anthracis.8cpu.output"
```

### Dependency

No dependency.

### Usage

```bash
OPaver (Omics Pathway Viewer) is a web-based viewer to provide 
an integrated and interactive visualization of omics data in KEGG maps.

Version: v0.3

opaver_anno.pl [OPTIONS] -g <GFF3>
	--gff3|g    genome annotation in gff3 file (with EC#)

[OPTIONS]
	--outdir|o
	--prefix|p
	--ecinfojson|e
	--pwyinfojson|y
```

### Example for a 3 time points dataset

Change directory to the example dir: 

```
cd test/
```

Test GFF3 file is a Bacillus anthracis genome annotation generated at bioedge.lanl.gov (B.anthracis.8cpu).

```
../../scripts/opaver_anno.pl -g B.anthracis.8cpu.gff --outdir B.anthracis.8cpu.output

# link output to the viewer's data directory
cd ../../opaver_web/data/
ln -s ../../test/B.anthracis.8cpu.output .
```

Open viewer with default browser in MacOS:

```
cd ../
python -m http.server 8000 &
open "http://localhost:8000/pathway_anno.html?data=B.anthracis.8cpu.output"
```