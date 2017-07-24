mkdir output_4wk output_6wk output_8wk

# Run opaver.pl to gather KEGG info and expression info of time point 4wk
../../scripts/opaver.pl -a FC_WC_4wk_S_Pro.txt -t FC_WC_4wk_S_Tran.txt -m FC_PrimaryMetabolites_stem_4wk.txt --outdir output_4wk

# Copy KEGG map information with other time points. This step is optional but recommended. It will save a lot of time querying KEGG over internet.
cp output_4wk/info_*.json output_6wk
cp output_4wk/info_*.json output_8wk

# Process 6wk and 8wk
../../scripts/opaver.pl -a FC_WC_6wk_S_Pro.txt -t FC_WC_6wk_S_Tran.txt -m FC_PrimaryMetabolites_stem_6wk.txt --outdir output_6wk
../../scripts/opaver.pl -a FC_WC_8wk_S_Pro.txt -t FC_WC_8wk_S_Tran.txt -m FC_PrimaryMetabolites_stem_8wk.txt --outdir output_8wk

# run opaver.r to generate color coded KEGG map
../../scripts/opaver.r --wd=output_4wk
../../scripts/opaver.r --wd=output_6wk
../../scripts/opaver.r --wd=output_8wk
