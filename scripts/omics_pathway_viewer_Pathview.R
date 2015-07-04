#!/usr/bin/env Rscript

## Collect arguments
args <- commandArgs(TRUE)
 
## Default setting when no arguments passed
if(length(args) < 1) {
  args <- c("--help")
}
 
## Help section
if("--help" %in% args) {
  cat("
      omics_pathway_viewer_Pathview.R
 
      Arguments:
      --pwy=<PATH>     - path of exp_pathway.txt
      --exp=<PATH>     - path of exp_gene.txt
      --outdir=<DIR>   - output directory
      --help           - print this help
 
      Example:
	  ./omics_pathway_viewer_Pathview.R --pwy=exp_pathway.txt --exp=exp_gene.txt --outdir=output\n\n")

	q(save="no")
}

## Parse arguments (we expect the form --arg=value)
parseArgs <- function(x) strsplit(sub("^--", "", x), "=")
argsDF <- as.data.frame(do.call("rbind", parseArgs(args)))
argsL <- as.list(as.character(argsDF$V2))
names(argsL) <- argsDF$V1

pwyFile <- argsL$pwy
expFile <- argsL$exp
dir     <- argsL$outdir

## pwy
if(is.null(argsL$pwy)) {
	pwyFile <- "exp_pathway.txt";
}
 
## exp 
if(is.null(argsL$exp)) {
	expFile <- "exp_gene.txt";
}

## outdir
if(is.null(argsL$outdir)) {
	dir <- getwd()
}

print(pwyFile);
print(expFile);
print(dir);

setwd(dir)

library(pathview) 
options(bitmapType="cairo")
pathway<-read.table(file=pwyFile, sep="\t", colClasses="character", quote="") 
exp_matrix_table<-read.table(file=expFile, sep="\t", header=TRUE)
#only keep sample log FC columns
exp_matrix <- as.matrix(exp_matrix_table[,4:length(exp_matrix_table[1,])])
#exp_matrix[,1] <- log2(exp_matrix[,1])

#proxy settings
Sys.setenv(http_proxy="")
#Sys.getenv("https_proxy")

#normalize by 3rd Quantile.
qpp <- quantile(exp_matrix[,1][exp_matrix[,1]>0], na.rm=T, c(0.75))
qpn <- quantile(exp_matrix[,1][exp_matrix[,1]<0], na.rm=T, c(0.25))
qtp <- quantile(exp_matrix[,2][exp_matrix[,2]>0], na.rm=T, c(0.75))
qtn <- quantile(exp_matrix[,2][exp_matrix[,2]<0], na.rm=T, c(0.25))
qval <- data.frame(qpp,qpn,qtp,qtn)
qval <- abs(qval)
qval[is.na(qval)] <- 1
exp_matrix[,1][which(exp_matrix[,1]>0)] <- exp_matrix[,1][which(exp_matrix[,1]>0)]/max(qval$qpp,qval$qpn)
exp_matrix[,1][which(exp_matrix[,1]<0)] <- exp_matrix[,1][which(exp_matrix[,1]<0)]/max(qval$qpp,qval$qpn)
exp_matrix[,2][which(exp_matrix[,2]>0)] <- exp_matrix[,2][which(exp_matrix[,2]>0)]/max(qval$qtp,qval$qtn)
exp_matrix[,2][which(exp_matrix[,2]<0)] <- exp_matrix[,2][which(exp_matrix[,2]<0)]/max(qval$qtp,qval$qtn)

#KO gene id as rownames
rownames(exp_matrix)=exp_matrix_table[,1]
sample_size<-length(exp_matrix[1,])
for (i in 1:length(pathway$V1)){
	pv.out<-pathview(
		gene.data=exp_matrix[,1:sample_size],
		pathway.id=pathway$V1[i],
		kegg.native = T,
		species="ko",
		same.layer=T)
}
