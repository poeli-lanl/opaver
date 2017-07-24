var global_overview_pwy = {
	"01100": "Metabolic pathways",
	"01110": "Biosynthesis of secondary metabolites",
	"01120": "Microbial metabolism in diverse environments",
	"01200": "Carbon metabolism",
	"01210": "2-Oxocarboxylic acid metabolism",
	"01212": "Fatty acid metabolism",
	"01230": "Biosynthesis of amino acids",
	"01220": "Degradation of aromatic compounds"
};

// KEGG map and time point selector
function addSelector(mapdiv, mapid, dir, tpdir){
	// default time point settings file
	var settings_json = dir+'/settings.json';

	// Time point selector
	$.getJSON( settings_json, function(data){
		var selectdivdom = $('<div class="ui-field-contain">');
		var selectdom = $('<select name="timepoint-selector" id="timepoint-selector" data-mini="true">');
		$.each(data, function(idx, tpinfo){
			select_flag=""
			if( tpdir == tpinfo.dir){
				select_flag="selected"
			}
			var odom = $('<option id="tp_selec'+idx+'" value="'+tpinfo.dir+'" '+select_flag+' >'+tpinfo.name+' ('+tpinfo.desc+')</option>');
			selectdom.append(odom);
		});
		selectdom.on( "change", function(){
			if( this.value ){
				drawMap(mapdiv, $('#pathway-selector').val(), showicon, org, dir, this.value, false);
			}
		});
		selectdivdom.append($('<label for="timepoint-selector" style="width:inherit;">Time point: </label>'));
		selectdivdom.append(selectdom);
		$("#"+mapdiv).before(selectdivdom);
		selectdom.selectmenu({ inline: true })
		//codes for sorting options
		var selectList = $('#featuredSelectField option');
		selectList.sort(function(a,b){
			a = a.value;
			b = b.value;
			return a-b;
		});
		$('#featuredSelectField').html(selectList);
	});

	// KEGG map selector
	var pwytab = dir+'/'+tpdir+'/exp_pathway.txt';
	// retrieve the list of all KEGG map at the time point
	$.get( pwytab, function(data){
		var selectdivdom = $('<div class="ui-field-contain">');
		var selectdom = $('<select name="pathway-selector" id="pathway-selector" data-mini="true">');
		var tsv = $.tsv.parseRows(data);
		$.each(tsv, function(idx,pwy){
			var note = "";
			if( typeof(global_overview_pwy[pwy[0]]) != "undefined" ){ note = " [View only]"; }
			var	select_flag="";
			if( mapid == pwy[0] ){ select_flag="selected"; }
			if( typeof(pwy[1]) != "undefined" ){
				var odom = $('<option id="map_selec'+pwy[0]+'" value="'+pwy[0]+'" '+select_flag+' >'+pwy[0]+' '+pwy[2]+' ('+pwy[1]+') '+note+'</option>');
				selectdom.append(odom);
			}
		});
		selectdom.on("change",function(){
			if( this.value ){
				drawMap(mapdiv, this.value, showicon, org, dir, $('#timepoint-selector').val(), true);
			}
		});
		
		selectdivdom.append($('<label for="pathway-selector" style="width:inherit;">Jump to KEGG Pathway Map:</label>'));
		selectdivdom.append(selectdom);
		$("#"+mapdiv).before(selectdivdom);
		selectdom.selectmenu({ inline: true })
		//codes for sorting options
		var selectList = $('#featuredSelectField option');
		selectList.sort(function(a,b){
			a = a.value;
			b = b.value;
			return a-b;
		});
		$('#featuredSelectField').html(selectList);
	});
}

function drawMap(mapdiv, mapid, gene_show, org, dir, tp, reload_map) {
	mapid      = mapid;                               //initial map
	showicon   = showicon || 2;                       //show number of genes icon if number of genes > gene_show
	org        = org || "ko";                         //default organism
	type       = org === "ko" ? "ortholog" : "gene";  //enzyme rect type
	var mapxml = dir+'/'+tp+'/'+org+mapid+'.xml';
	var expjson = dir+'/'+tp+'/'+org+mapid+'.exp.json';
	if( reload_map ){
		//clean map
		$("#"+mapdiv).empty();
		$(".tooltipster-base").remove();
		//loading background pathway map		
		$("#"+mapdiv).width(0);
		$("#"+mapdiv).height(0);
		var mapImg = $("<img id='map-image'>");
		mapImg.attr("src", dir+"/"+tp+'/'+org+mapid+".pathview.multi.png");
		$("#"+mapdiv).append(mapImg);
		mapImg.load(function(){
			var originalWidth = $("#"+mapdiv+" img")[0].naturalWidth; 
			var originalHeight = $("#"+mapdiv+" img")[0].naturalHeight;
			$("#"+mapdiv).width(originalWidth);
			$("#"+mapdiv).height(originalHeight);
			//create map title
			var titledom = $('<div class="main_title">');
			var note = "";
			if( typeof(global_overview_pwy[mapid]) != "undefined" ){ note = " [Global and overview pathways are not supported]"; }
			titledom.html("Pathway: "+org+mapid+note+" ");
			if( prev_mapid.length > 0 ){
				var backbtn = $('<a href="#" data-mini="true" class="ui-btn ui-icon-back ui-btn-icon-notext ui-corner-all">');
				backbtn.on("click",function(){
					mapid = prev_mapid.pop(); //the first one is current map
					mapid = prev_mapid.pop();
					drawMap("keggmap", mapid, showicon, org, dir);
				});
				titledom.append(backbtn);
			}
			$("#"+mapdiv).append(titledom);
		});
	}

	//load expression/annotation json file
	$.getJSON( expjson, function(data){
		sessionStorage.annojson = data;
	}).fail( function(){
		alert( "ERROR: Failed to read json file from "+expjson+"." );
	});

	//load KGML
	$.ajax({
		type: "get",
		url: mapxml,
		dataType: "xml",
		beforeSend: function(){
			$.mobile.loading( "show", {
 					text: "Loading KEGG map"+mapid+"...",
 					textVisible: true,
 					theme: "b"
			});
		},
		complete: function(){
			$.mobile.loading( "hide" );
		},
		success: function(data) {
			//COMPOUND
			$(data).find( "graphics[name^='C']" ).each(function(){
				var url = $(this).parent().attr("link");
				var cid = $(this).attr("name"); //cpd id
				var x = $(this).attr("x")-$(this).attr("width")/2;
				var y = $(this).attr("y")-$(this).attr("height")/2;
				var dom;
				dom = "<a class='compound-area' href='"+url+"' target='new' title='cpd: "+cid+" &lt;br/&gt; &lt;img src=&quot;http://rest.kegg.jp/get/"+cid+"/image&quot;/&gt;' style='left:"+x+"px;top:"+y+"px;'></a>";
				$("#"+mapdiv).append(dom);
				var tooltipcontent = $( '<div>' );
				
				//for UNKNOWN reason, sessionStorage.annojson became undefined occasionally
				//the temporary solution is trying to load again
				if( typeof(sessionStorage.annojson) == 'undefined' ){
					$.getJSON( expjson, function(data){
						sessionStorage.annojson=data;
						alert("Load "+expjson+" again.")
					});
				}
				//move sessionStorage.annojson out of "getJSON -> function" might help
				if( typeof(sessionStorage.annojson[cid]) == 'undefined' ){
					$("#"+mapdiv+" .compound-area").tooltipster({contentAsHTML: true, arrow: false, offsetX: 4, offsetY: 20, position: 'right', interactive: true});
				}
				else{
					var idtag = $('<span class="tag-label">'+cid+'</span>');
					tooltipcontent.append(idtag);
					var tabledom = $('<table data-role="table" data-mode="reflow" class="gene-info ui-responsive">');
					var tbodydom = $('<tbody>');
					$('<tr>')
						.append( $('<td>').html('Name') )
						.append( $('<td>').html( sessionStorage.annojson[cid].info.name ) )
						.appendTo(tbodydom);
					
					var pathwayTd = $('<td>');
					var pwys = sessionStorage.annojson[cid].info.pathway.split(", ");
					$.each( pwys, function(idx, pwy){
						$('<a data-ajax="false" style="margin-right:0.5em">')
							.html(pwy)
							.on("click",function(){ if(pwy!=mapid){drawMap("keggmap", pwy, showicon);}})
							.appendTo( pathwayTd );
					});
					$('<tr>')
						.append( $('<td>').html('Pathway') )
						.append( pathwayTd )
						.appendTo(tbodydom);
					$('<tr>')
						.append( $('<td>').html('Desc') )
						.append( $('<td>').html( sessionStorage.annojson[cid].info.name ) )
						.appendTo(tbodydom);
					$('<tr>')
						.append( $('<td>').html('Formula') )
						.append( $('<td>').html( '<img src="http://rest.kegg.jp/get/'+cid+'/image"></img>' ) )
						.appendTo(tbodydom);
					
					tabledom.table();
					tabledom.append(tbodydom);
					tooltipcontent.append(tabledom);
					
					if( $(sessionStorage.annojson[cid].cpd).length ){
						var tabledom = $('<table data-role="table" data-mode="reflow" class="gene-info ui-responsive">');
						var theaddom = $('<thead>');
						$('<tr>').append( $('<th>').html('Compound') )
							 .append( $('<th>').html('logFC') )
							 .append( $('<th>').html('P-value') )
							 .appendTo(theaddom);
						
						var tbodydom = $('<tbody>');
						$.each(sessionStorage.annojson[cid].cpd, function( name, cinfo){
							$('<tr>').append( $('<td>').html( name ) )
								 .append( $('<td>').html( cinfo.logfc ) )
								 .append( $('<td>').html( cinfo.pvalue ) )
								 .appendTo(tbodydom);
						});
						tabledom.table();
						tabledom.append(theaddom);
						tabledom.append(tbodydom);
						tooltipcontent.append(tabledom);
					}
					//if( $("#"+mapdiv+" .compound-area").hasClass("tooltipstered") ){
					//	$("#"+mapdiv+" .compound-area").tooltipster('destroy')
					//}
					$("#"+mapdiv+" .compound-area").tooltipster({content: tooltipcontent, arrow: false, offsetX: 4, offsetY: 20, position: 'right', interactive: true});
				}
			});
			//ORTHOLOG
			$(data).find( "entry[type='"+type+"'] > graphics" ).each(function(){
				var url = $(this).parent().attr("link");
				var name = $(this).parent().attr("name");
				var x = $(this).attr("x")-1-$(this).attr("width")/2;
				var y = $(this).attr("y")-2-$(this).attr("height")/2;
				var dom;
				dom = "<a class='enzyme-area' alt='"+name+"' href='"+url+"' target='new' title='"+name+"' style='left:"+x+"px;top:"+y+"px;'></a>";
				var jdom = $(dom);
				jdom.tooltipster({interactive: true});
				jdom.appendTo($("#"+mapdiv));
				//check if tooltip needs
				var regex = new RegExp(org+":", "g")
				var idstring = name.replace(regex, "");
				var idarray = idstring.split(" ");
				var ids = $.map( idarray, function( id, i ) {
					//for UNKNOWN reason, sessionStorage.annojson became undefined occasionally
					//the temporary solution is trying to load again
					if( typeof(sessionStorage.annojson) == 'undefined' ){
						$.getJSON( expjson, function(data){sessionStorage.annojson=data;} );
					}
					//move sessionStorage.annojson out of "getJSON -> function" might help
					if( typeof(sessionStorage.annojson[id]) != 'undefined' ){
						return id;
					}
				});
				var tooltipcontent = $( '<div>' );
				var tranIcon       = $( '<div class="gene-number-icon tran-number">' ).html(0);
				var protIcon       = $( '<div class="gene-number-icon prot-number">' ).html(0);
				$.each(ids, function(index, id){
					//add transcriptomic gene number icon
					if( $(sessionStorage.annojson[id].tran).length ){
						var x=jdom.width()-6;
						var y=-8;
						contentdom = tranIcon;
						var num = contentdom.html();
						var tolnum = parseInt(num) + Object.keys(sessionStorage.annojson[id].tran).length;
						contentdom.html( tolnum );
						contentdom.css( "left", x+"px" );
						contentdom.css( "top", y+"px" );
						
					}
					//add proteomic gene number icon
					if( $(sessionStorage.annojson[id].prot).length ){
						var x=-6;
						var y=-8;
						contentdom = protIcon;
						var num = contentdom.html();
						var tolnum = parseInt(num) + Object.keys(sessionStorage.annojson[id].prot).length;
						contentdom.html( tolnum );
						contentdom.css( "left", x+"px" );
						contentdom.css( "top", y+"px" );
					}
					//tooltip content
					//KEGG ID information
					var idtag = $('<span class="tag-label">'+org+':'+id+'</span>');
					idtag.on("click", function(){
						$("#"+mapdiv).find("a.enzyme-area.glow").removeClass("glow");
						$("#"+mapdiv).find("a.enzyme-area[alt*='"+id+"']").addClass("glow");
					});
					tooltipcontent.append(idtag);
					var tabledom = $('<table data-role="table" data-mode="reflow" class="gene-info ui-responsive">');
					var tbodydom = $('<tbody>');
					$('<tr>')
						.append( $('<td>').html('Name') )
						.append( $('<td>').html( sessionStorage.annojson[id].info.name ) )
						.appendTo(tbodydom);
					
					var pathwayTd = $('<td>');
					var pwys = sessionStorage.annojson[id].info.pathway.split(", ");
					$.each( pwys, function(idx, pwy){
						$('<a data-ajax="false" style="margin-right:0.5em">')
							.html(pwy)
							.on("click",function(){ if(pwy!=mapid){drawMap("keggmap", pwy, showicon);}})
							.appendTo( pathwayTd );
					});
					$('<tr>')
						.append( $('<td>').html('Pathway') )
						.append( pathwayTd )
						.appendTo(tbodydom);
					$('<tr>')
						.append( $('<td>').html('Desc') )
						.append( $('<td>').html( sessionStorage.annojson[id].info.definition ) )
						.appendTo(tbodydom);
					tabledom.table();
					tabledom.append(tbodydom);
					tooltipcontent.append(tabledom);
					
					//add proteomics gene info
					if( $(sessionStorage.annojson[id].prot).length ){
						tooltipcontent.append($('<span>').html("Proteomics ("+Object.keys(sessionStorage.annojson[id].prot).length+")"));
						var tabledom = $('<table data-role="table" data-mode="reflow" class="gene-info ui-responsive">');
						var theaddom = $('<thead>');
						$('<tr>').append( $('<th>').html('Gene') )
							 .append( $('<th>').html('P-value') )
							 .append( $('<th>').html('logFC') )
							 .appendTo(theaddom);
						
						var tbodydom = $('<tbody>');
						$.each(sessionStorage.annojson[id].prot,function(gene,ginfo){
							$('<tr>').append( $('<td>').html( gene ) )
								 .append( $('<td>').html( ginfo.pvalue ) )
								 .append( $('<td>').html( ginfo.logfc ) )
								 .appendTo(tbodydom);
						});
						tabledom.table();
						tabledom.append(theaddom);
						tabledom.append(tbodydom);
						tooltipcontent.append(tabledom);
					}
					//add transcriptomic gene info
					if( $(sessionStorage.annojson[id].tran).length ){
						tooltipcontent.append($('<span>').html("Transcriptomics ("+Object.keys(sessionStorage.annojson[id].tran).length+")"));
						var tabledom = $('<table data-role="table" data-mode="reflow" class="gene-info ui-responsive">');
						var theaddom = $('<thead>');
						$('<tr>').append( $('<th>').html('Gene') )
							 .append( $('<th>').html('P-value') )
							 .append( $('<th>').html('logFC') )
							 .appendTo(theaddom);
						
						var tbodydom = $('<tbody>');
						$.each(sessionStorage.annojson[id].tran,function(gene,ginfo){
							$('<tr>').append( $('<td>').html( gene ) )
								 .append( $('<td>').html( ginfo.pvalue ) )
								 .append( $('<td>').html( ginfo.logfc ) )
								 .appendTo(tbodydom);
						});
						tabledom.table();
						tabledom.append(theaddom);
						tabledom.append(tbodydom);
						tooltipcontent.append(tabledom);
					}
				});
				if( ids.length && typeof global_overview_pwy[mapid] === "undefined" ){
					if( parseInt(tranIcon.html()) >= showicon ){
						jdom.append(tranIcon)
					}
					if( parseInt(protIcon.html()) >= showicon ){
						jdom.append(protIcon)
					}
					jdom.tooltipster('destroy');
					jdom.tooltipster({content: tooltipcontent, arrow: false, interactive: true, offsetY: -100, position: 'right'});
				}
			});
			//save current mapid
			prev_mapid.push(mapid);
		},
		error: function() {
			var popupdom = $('<div data-role="popup" id="popupDialog" data-overlay-theme="b" data-theme="b" data-dismissible="false" style="max-width:400px;">');
				var popupheader = $('<div data-role="header" data-theme="a">').append($('<h2>Pathway Not Available</h2>'));
			popupdom.append(popupheader);
			
			var popmain = $('<div role="main" class="ui-content">')
			    		.append($('<h3 class="ui-title">Global and overview pathways are not supported.</h3>'))
			    		.append($('<p>Press OK to bring you back.</p>'))
			    		.append($('<a href="#" class="ui-btn ui-corner-all ui-shadow ui-btn-inline ui-btn-b" data-rel="back">Ok</a>'));
			popupdom.append(popmain);
			popupdom.popup({
				afterclose: function( event, ui ) {
					mapid = prev_mapid.pop();
					drawMap("keggmap", mapid, showicon);
				}
			});
			//$("#"+mapdiv).append(popupdom);
			popupdom.popup('open');
		}
	});
}
function GetURLParameter(sParam)
{
	var sPageURL = window.location.search.substring(1);
	var sURLVariables = sPageURL.split('&');
	for (var i = 0; i < sURLVariables.length; i++) 
	{
		var sParameterName = sURLVariables[i].split('=');
		if (sParameterName[0] == sParam) 
		{
			return sParameterName[1];
		}
	}
}