dir <- getwd()
setwd(dir)
library(pathview) 
options(bitmapType="cairo")
pathway<-read.table(file="exp_pathway.txt",sep="\t",colClasses="character",quote="") 
exp_matrix_table<-read.table(file="exp_gene.txt",sep="\t",header=TRUE)
#only keep sample log FC columns
exp_matrix <- as.matrix(exp_matrix_table[,4:length(exp_matrix_table[1,])])
#exp_matrix[,1] <- log2(exp_matrix[,1])

#proxy settings
#Sys.getenv(http_proxy="")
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
