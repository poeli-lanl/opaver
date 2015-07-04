#run 2015-05-23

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
