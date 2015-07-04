#!/usr/bin/env perl
# parse_prot_tran_data.pl
# ver 0.1
# 2014/09/13
#
# Po-E (Paul) Li
# B-11
# Los Alamos National Lab.

# 2015/05/23
# - add codes to take average proteomic data if genes has multiple expression level

use strict;
use Getopt::Long;
use FindBin qw($Bin);
use LWP::UserAgent;
use JSON;
use strict;

$|=1;
my %opt;
my $res=GetOptions( \%opt,
    'prot|a=s',
    'prot_pv_cutoff|ap=s',
    'tran|t=s',
    'tran_pv_cutoff|tp=s',
    'outdir|o=s',
    'prefix|p=s',
    'koinfojson|k=s',
    'pwyinfojson|y=s',
    'help|?') || &usage();

if ( $opt{help} || !-e  $opt{prot} ) { &usage(); }

# Create a user agent
my $ua = LWP::UserAgent->new();
$ua->env_proxy;

#init
my $prefix  = defined $opt{prefix} ? $opt{prefix} : "output";
my $outdir  = defined $opt{outdir} ? $opt{outdir} : "./$prefix";
my $prot_p  = defined $opt{prot_pv_cutoff} ? $opt{prot_pv_cutoff} : 0.05;
my $tran_p  = defined $opt{tran_pv_cutoff} ? $opt{tran_pv_cutoff} : 0.05;
my $kojson  = defined $opt{koinfojson} ? $opt{koinfojson} : "$outdir/ko_info.json";
my $pwyjson = defined $opt{pwyinfojson} ? $opt{pwyinfojson} : "$outdir/pathway_info.json";
my ($koinfo,$pwyinfo,$map,$prot,$tran,$pathway,$gene_exp,$geneid2ko);

$koinfo = &retrieveKoInfoJson( $kojson ) if -e $kojson;

#init pathway info
if( -e $pwyjson ){
	$pwyinfo = &retrievePathwayInfoJson($pwyjson);
}
if( ! defined $pwyinfo->{"00010"} ){
	$pwyinfo =  &builtPathwayInfoJson();
	&writeJSON($pwyinfo, $pwyjson);
}

`mkdir -p $outdir`;
die "[ERROR] Can't create output directory: $!\n" unless -d $outdir;

my $time = time;

print STDERR "\n[INFO] Parsing TRAN files...\n";
my ($t_pos,$t_neg) = &parseTran($opt{tran});
print STDERR "\n[INFO] Parsing PROT files...\n";
my ($p_pos,$p_neg) = &parseProt($opt{prot});

foreach my $ko ( keys $tran ){
	my @mapid = split /, /, $koinfo->{$ko}->{pathway};
	foreach my $mapid (@mapid){
		$map->{$mapid}->{$ko}->{tran} = $tran->{$ko};
		$map->{$mapid}->{$ko}->{info} = $koinfo->{$ko} if !defined $map->{$mapid}->{$ko}->{info};
	}
}

foreach my $ko ( keys $prot ){
	my @mapid = split /, /, $koinfo->{$ko}->{pathway};
	foreach my $mapid (@mapid){
		$map->{$mapid}->{$ko}->{prot} = $prot->{$ko};
		$map->{$mapid}->{$ko}->{info} = $koinfo->{$ko} if !defined $map->{$mapid}->{$ko}->{info};
	}
}

print STDERR "Writing expression data...";
open OUT, ">$outdir/exp_gene.txt" or die "[ERROR] Can't write expression file: $!\n";
print OUT "KO\tPROT_GENE\tTRAN_GENE\tPROT\tTRAN\n";
foreach my $ko ( keys %$gene_exp ){
	next unless $ko;
	my $p  = $gene_exp->{$ko}->{prot}->{val};
	my $t  = $gene_exp->{$ko}->{tran}->{val};
	my $pg = $gene_exp->{$ko}->{prot}->{gene};
	my $tg = $gene_exp->{$ko}->{tran}->{gene};

	printf OUT "%s\t%s\t%s\t%s\t%s\n",
		$ko,
		defined $pg ? $pg : "",
		defined $tg ? $tg : "",
		#defined $p  ? ($p>0?$p/$p_pos:$p/$p_neg) : "",
		#defined $t  ? ($t>0?$t/$t_pos:$t/$t_neg) : "";
		defined $p  ? $p : "",
		defined $t  ? $t : "";
}
close OUT;
print STDERR "Done\n";

print STDERR "Writing pathway list...";
open OUT, ">$outdir/exp_pathway.txt" or die "[ERROR] Can't write pathway file: $!\n";
foreach my $mapid ( sort {$pathway->{$b}<=>$pathway->{$a}} keys %$pathway ){
	print OUT "$mapid\t$pathway->{$mapid}\t$pwyinfo->{$mapid}\n";
}
close OUT;
print STDERR "Done\n";

print STDERR "Writing expression JSON files...";
foreach my $mapid ( keys %$map ){
    &writeJSON($map->{$mapid}, "$outdir/ko$mapid.exp.json");
}
print STDERR "Done\n";

print STDERR "Writing KO JSON files...";
&writeJSON($koinfo, "$outdir/ko_info.json");
print STDERR "Done\n";

####################################################################################

sub parseTran {
	my $file = shift;
	my $max_pos=0;
	my $max_neg=0;

	open TRANS, $file or die "[ERROR] Can't open transcriptomics data: $!\n";
	foreach (<TRANS>){
		chomp;
		next if /^GENE/;
		my ($gene,$logfc,$logcpm,$pvalue,$fdr,$pfam,$kog,$ec,$kostr,$go) = split /\t/, $_;
		next if !$kostr;
		
		$kostr =~ s/"//g;
		my @temp = split /,/, $kostr;

		foreach my $ko ( @temp ){
			next if $ko !~ /^K/;
			$geneid2ko->{$gene} = $ko;
			next if $pvalue > $tran_p;
			
			if($logfc > 0){
				$max_pos = $logfc if $logfc > $max_pos;
			}
			else{
				$max_neg = abs($logfc) if abs($logfc) > $max_neg;
			}

			$tran->{$ko}->{$gene}->{logfc}=$logfc;
			$tran->{$ko}->{$gene}->{pvalue}=$pvalue;

			&getKoInfo($ko);
			
			if( abs($logfc) > abs($gene_exp->{$ko}->{tran}->{val}) ){
				$gene_exp->{$ko}->{tran}->{val} = $logfc;
				$gene_exp->{$ko}->{tran}->{gene}= $gene;
			}
			print "$gene\t$ko\t$logfc\n";

			die "[ERROR] Conflict geneId <=> ko mapping: $gene => $geneid2ko->{$gene} and $ko!\n" if defined $geneid2ko->{$gene} && $geneid2ko->{$gene} ne $ko; 
		}
	}
	close TRANS;
	return ($max_pos,$max_neg);
}

sub parseProt {
	my $file = shift;
	my $max_pos = 0;
	my $max_neg = 0;

	open PROT, $file or die "[ERROR] Can't open proteomics data: $!\n";
	foreach (<PROT>){
		chomp;
		next if /^N/; #skip header
		next if /^$/; #skip header
		next if /^#/; #skip header
		my ($n,$unused,$total,$cov,$cov_50,$cov_95,$acc,$gene,$spe,$pep,$exlvl,$pval) = split /\t/, $_;
		$pval ||= 0;
		next if !$exlvl;
		next if $pval > $prot_p;
		my $ko = $geneid2ko->{$gene};
		next unless $ko;

		#modified to combine more than 1 results
		$prot->{$ko}->{$gene}->{logfc}||=0;
		$prot->{$ko}->{$gene}->{logfc}+=$exlvl;
		$prot->{$ko}->{$gene}->{pvalue}||=0;
		$prot->{$ko}->{$gene}->{pvalue}+=$pval;
		$prot->{$ko}->{$gene}->{logfc_cnt}||=0;
		$prot->{$ko}->{$gene}->{logfc_cnt}++;
		&getKoInfo($ko);
		
		print "$gene\t$ko\t$exlvl\n";
	}
	close PROT;

	foreach my $ko (keys $prot){
		foreach my $gene (keys $prot->{$ko}){
			my $exlvl_tol = $prot->{$ko}->{$gene}->{logfc};
			my $pvalue_tol = $prot->{$ko}->{$gene}->{pvalue};
			my $cnt = $prot->{$ko}->{$gene}->{logfc_cnt};
			delete $prot->{$ko}->{$gene}->{logfc_cnt};

			$prot->{$ko}->{$gene}->{logfc} = log2($exlvl_tol/$cnt);
			$prot->{$ko}->{$gene}->{pvalue} = $pvalue_tol/$cnt;

			my $exlvl = $prot->{$ko}->{$gene}->{logfc};
	
			if($exlvl > 0){
				$max_pos = $exlvl if $exlvl > $max_pos;
			}
			else{
				$max_neg = abs($exlvl) if abs($exlvl) > $max_neg;
			}
		
			$gene_exp->{$ko}->{prot}->{val}||=0;
			my $val = $gene_exp->{$ko}->{prot}->{val};

			if( abs($exlvl) > abs($val) ){
				$gene_exp->{$ko}->{prot}->{val} =$exlvl;
				$gene_exp->{$ko}->{prot}->{gene}=$gene;
			}
		}
	}
	return ($max_pos,$max_neg);
}

sub log2 {
	my $v = shift;
	return (log($v)/log(2));
}

sub writeJSON {
    my ($map, $outfile) = @_;
    open OUT, ">$outfile" or die "[ERROR] Can't write JSON file: $!\n";
    my $json_text = to_json($map, {utf8 => 1, pretty => 1});
    print OUT $json_text;
    close OUT;
}

sub retrieveKoInfoJson {
	my $jsonfile = shift;
	open JSON, $jsonfile or die "[ERROR] Can't read KO info JSON file: $!\n";
	local $/ = undef;
	my $json_text = from_json(<JSON>);
	close JSON;
	return $json_text;
}

sub retrievePathwayInfoJson {
	my $jsonfile = shift;
	open JSON, $jsonfile or die "[ERROR] Can't read Pathway info JSON file: $!\n";
	local $/ = undef;
	my $json_text = from_json(<JSON>);
	close JSON;
	return $json_text;
}

sub builtPathwayInfoJson {
	# URL for service
	my $url = "http://rest.kegg.jp/list/pathway";
	my $response = $ua->post("$url");
	my $pwy;
	
	# Check for HTTP error codes
	print STDERR "ERROR: http://rest.kegg.jp/list/pathway\n" unless ($response->is_success); 
	  
	# Output the entry
	my $content = $response->content();
	my @lines = split /\n/, $content;
	
	foreach my $line (@lines){
		my ($id,$name) = $line =~ /path:map(\d+)\t(.*)$/;
		$pwy->{$id} = $name;
	}
	return $pwy;
}

sub getKoInfo {
	my $ko = shift;
	my @p;

	if( defined $koinfo->{$ko} ){
		my $info = $koinfo->{$ko};
		my @mapids = split /, /, $info->{pathway};
		foreach my $mapid ( @mapids ){
			$pathway->{$mapid} ||= 0;
			$pathway->{$mapid}++;
		}
	}
	else{
		# URL for service
	    my $info;
	    my $url = "http://rest.kegg.jp/get";
		my $response = $ua->post("$url/ko:$ko");
	
		# Check for HTTP error codes
		print STDERR "No ko:$ko info found.\n" unless ($response->is_success); 
		  
		# Output the entry
		my $content = $response->content();
		my @lines = split /\n/, $content;
	
		my $pwyflag=0;
		foreach my $line (@lines){
			last if $line =~ /^\w+/ && $pwyflag;
			$pwyflag = 1 if $line =~ /PATHWAY\s+/;
			if( $pwyflag ){
				if( $line =~ /\s+ko(\d+)/ ){
					push @p, $1; 
					$pathway->{$1} = 1;
				}
			}
	        else{
	            $info->{name}       = $1 if $line =~ /NAME\s+(.*);?$/;
	            $info->{definition} = $1 if $line =~ /DEFINITION\s+(.*)$/;
	        }
		}
	    $info->{pathway} = join ", ", @p;
		$koinfo->{$ko} = $info;
	}
}

sub timeInterval{
    my $now = shift;
    $now = time - $now;
    return sprintf "%02d:%02d:%02d", int($now / 3600), int(($now % 3600) / 60), int($now % 60);
}

sub usage {
print <<__END__;

$0 [OPTIONS] -a <PROT> -t <TRAN>
	--prot|a              protein expression data
	--tran|t              transcriptom expression data

[OPTIONS]
	--prot_pv_cutoff|ap   pvalue cutoff, default is 0.05
	--tran_pv_cutoff|tp   pvalue cutoff, default is 0.05
	--outdir|o
	--prefix|p
	--koinfojson|k
	--pwyinfojson|y

__END__
exit();
}
