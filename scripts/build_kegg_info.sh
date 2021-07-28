#!/usr/bin/env bash

mkdir -p kegg_info
cd kegg_info

curl http://rest.kegg.jp/list/pathway > kegg_pathway_list.txt
curl http://rest.kegg.jp/list/ko > kegg_ko_list.txt
curl http://rest.kegg.jp/list/ec > kegg_ec_list.txt
curl http://rest.kegg.jp/list/compound > kegg_cpd_list.txt

mkdir -p kegg_pathway_image
mkdir -p kegg_pathway_kgml
mkdir -p kegg_info_ec
mkdir -p kegg_info_ko
mkdir -p kegg_info_cpd
mkdir -p kegg_info_pathway

parallel -j1 'wget --waitretry=1 --read-timeout=20 --timeout=15 -t 0 "http://rest.kegg.jp/get/map{}/image" -O kegg_pathway_image/map{}.png' ::: `cut -f1 kegg_pathway_list.txt | perl -p -e 's/path:map//'`
parallel -j1 'wget --waitretry=1 --read-timeout=20 --timeout=15 -t 0 "http://rest.kegg.jp/get/ec{}/kgml" -O kegg_pathway_kgml/ec{}.xml' ::: `cut -f1 kegg_pathway_list.txt | perl -p -e 's/path:map//'`
parallel -j1 'wget --waitretry=1 --read-timeout=20 --timeout=15 -t 0 "http://rest.kegg.jp/get/ko{}/kgml" -O kegg_pathway_kgml/ko{}.xml' ::: `cut -f1 kegg_pathway_list.txt | perl -p -e 's/path:map//'`

parallel -j1 --colsep '\t' 'wget --waitretry=1 --read-timeout=20 --timeout=15 -t 0 http://rest.kegg.jp/get/{1} -O kegg_info_ko/{}.txt' :::: kegg_ko_list.txt
parallel -j1 --colsep '\t' 'wget --waitretry=1 --read-timeout=20 --timeout=15 -t 0 http://rest.kegg.jp/get/{1} -O kegg_info_ec/{}.txt' :::: kegg_ec_list.txt
parallel -j1 --colsep '\t' 'wget --waitretry=1 --read-timeout=20 --timeout=15 -t 0 http://rest.kegg.jp/get/{1} -O kegg_info_cpd/{}.txt' :::: kegg_cpd_list.txt
parallel -j1 --colsep '\t' 'wget --waitretry=1 --read-timeout=20 --timeout=15 -t 0 http://rest.kegg.jp/get/{1} -O kegg_info_pathway/{}.txt' :::: kegg_pathway_list.txt

