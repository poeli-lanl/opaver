../../scripts/opaver.pl -a FC_WC_4wk_S_Pro.txt -t FC_WC_4wk_S_Tran.txt -m FC_PrimaryMetabolites_stem_4wk.txt --outdir output_4wk
../../scripts/opaver.pl -a FC_WC_6wk_S_Pro.txt -t FC_WC_6wk_S_Tran.txt -m FC_PrimaryMetabolites_stem_6wk.txt --outdir output_6wk
../../scripts/opaver.pl -a FC_WC_8wk_S_Pro.txt -t FC_WC_8wk_S_Tran.txt -m FC_PrimaryMetabolites_stem_8wk.txt --outdir output_8wk
../../scripts/opaver.r --outdir=output_4wk
../../scripts/opaver.r --outdir=output_6wk
../../scripts/opaver.r --outdir=output_8wk
