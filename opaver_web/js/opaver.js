let mapImg;
let kgml;
let interval;
let prev_mapid = [];
let scale_min_value = -2;
let scale_max_value = 2;
let pie_chart_data = {}


class expColor {
	constructor(min_fold, max_fold, interpolate="RdYlGn-i") {
		this.min_fold = min_fold;
		this.max_fold = max_fold;
		this.inverse = false
		this.image = "";
		switch (interpolate) {
			case "RdYlGn":
				this.interpolate = (function(t){return d3.interpolateRdYlGn(t)})
				this.image = "images/RdYlGn.png"
				break;
			case "RdYlGn-i":
				this.inverse = true
				this.interpolate = (function(t){return d3.interpolateRdYlGn(t)})
				this.image = "images/RdYlGn-inverse.png"
				break;
			case "RdYlBu":
				this.interpolate = (function(t){return d3.interpolateRdYlBu(t)})
				this.image = "images/RdYlBu.png"
				break;
			case "RdYlBu-i":
				this.inverse = true
				this.interpolate = (function(t){return d3.interpolateRdYlBu(t)})
				this.image = "images/RdYlBu-inverse.png"
				break;
			default:
				this.inverse = true
				this.interpolate = (function(t){return d3.interpolateRdYlGn(t)})
				this.image = "images/RdYlGn-inverse.png"	
				break;
		}
	}

	get_rgb(fold) {
		if (fold > this.max_fold) {
			fold = this.max_fold
		}
		else if (fold < this.min_fold) {
			fold = this.min_fold
		}

		let t = (fold - this.min_fold) / (this.max_fold - this.min_fold)
		if (this.inverse == true) {
			t = 1 - t
		}
		return this.interpolate(t)
	}
}

let is_global_overview_map = (function(mapid){
	return (mapid.startsWith("011") || mapid.startsWith("012"))
})

let _ctrl_params = (function(){
	id = $('#home-pathway-id').text()
	t = $('#timeseries-selector > div.active').attr("data-value")
	hm = $('#conflicts-handler > div.active').attr("data-value")
	return [id, Number(t), hm]
})

//
// addController
// 

function addController(mapdiv, mapid, proj_dir, tc) {
	// Zoom buttons
	$('#map-zoom-out').on("click", function(){
		let cur_zoom = Number($('#keggmap').css('zoom')) || 1;
		$('#keggmap').css('zoom', cur_zoom-0.1)
	})
	$('#map-zoom-reset').on("click", function(){
		$('#keggmap').css('zoom', 1)
	})
	$('#map-zoom-in').on("click", function(){
		let cur_zoom = Number($('#keggmap').css('zoom')) || 1;
		$('#keggmap').css('zoom', cur_zoom+0.1)
	})

	// Autoplay controller 
	$('#autoplay-switch > div').on("click", function () {
		if ($(this).attr("data-value") != "off") {
			let ivl_sec = Number($(this).attr("data-value"))

			// clear existing interval
			window.clearInterval(interval);

			$('#autoplay-switch > div').removeClass("active")
			$(this).addClass("active")

			interval = window.setInterval(function () {
				let target_tc = $('#timeseries-selector > div.active').next()
				if( target_tc.length==0 ){
					target_tc = $('#timeseries-selector > div:first')
				}
				target_tc.click()
			}, ivl_sec*1000);
		}
		else {
			window.clearInterval(interval);
			$(this).parent().find("div").removeClass('active');
			$(this).addClass('active');
		}
	});

	// Conflicts-handler
	$('#conflicts-handler > div').on("click", function () {
		let [id, t, hm] = _ctrl_params()
		hm = $(this).attr("data-value")
		$(this).parent().find("div").removeClass('active');
		$(this).addClass('active');
		drawMap(mapdiv, id, showicon, proj_dir, t, hm);
	});

	// timeseries changer
	$('#tc-previous').on("click", function () {
		$('#timeseries-selector > div.active').prev().click()
	})
	$('#tc-next').on("click", function () {
		$('#timeseries-selector > div.active').next().click()
	})

	// loading settings from settings.json file and adding time course options
	let settings_json = `${proj_dir}/settings.json`;

	let loadSettings = $.getJSON(settings_json, function (data) {
		// adding timeseries down-select menu
		let selectdom = $('#timeseries-selector');
		$.each(data, function (idx, tpinfo) {
			let odom = $(`<div id="tp_selec${idx}" data-value="${idx}" class="collapse-item">${tpinfo.desc}</option>`);
			if (tc == idx) {
				odom.addClass("active");
			}
			odom.on("click", function () {
				$(this).parent().find("div").removeClass('active');
				$(this).addClass('active');
				let [id, t, hm] = _ctrl_params()
				drawMap(mapdiv, id, showicon, proj_dir, idx, hm);
			});	
			odom.appendTo(selectdom);
		});

		// store settings_data
		localStorage.setItem('settings', JSON.stringify(data))
	})

	$.when(loadSettings).done(function () {
		settings_data = loadSettings.responseJSON

		// retrieve the list of all KEGG map at the time course
		let pwy_url = `${proj_dir}/overall_pathway.json`;
		let loadPwy = $.getJSON(pwy_url, function (data) {
			// add pathway map down-select menu
			data = data.sort(function(a, b) {
				return Number(b.sum_act)-Number(a.sum_act);
			});

			let selectdom = $('#pathway-selector');
			$.each(data, function (idx, pwy) {
				idx = pwy.mapid;
				let note = "";
				// add non-overview map only
				if (is_global_overview_map(idx)==false) {
					//note = " [View only]";
					let select_flag = "";
					if (!mapid) { mapid = idx }
					if (mapid == idx) {
						select_flag = "selected";
					}
					let odom = $(`<option id="map_selec${idx}" value="${idx}" ${select_flag}>${idx} ${pwy.name} (${pwy.tc_act})</option>`);
					selectdom.append(odom);
				}
			});
		});

		$.when(loadPwy).done(function () {
			$('#pathway-selector').selectpicker('refresh');

			$('#pathway-selector').on("change", function () {
				// when mapid selected, re-draw the kegg map
				mapid = $('#pathway-selector').val()
				let [id, t, hm] = _ctrl_params()
				drawMap("keggmap", mapid, showicon, proj_dir, t, hm);
			});
		})
	})
}
//
// drawMap
// 

function drawMap(mapdiv, mapid, showicon, proj_dir, tc, conflict_handler) {
	settings_data = JSON.parse(localStorage.getItem('settings'))
	mapid = mapid;        //initial map
	showicon = showicon;  //show number of genes icon if number of genes > gene_show

	let exp_color = new expColor(scale_min_value, scale_max_value);
	let types = settings_data[tc].exp_type
	let tc_dir = settings_data[tc].dir
	let expjson = `${proj_dir}/${tc_dir}/map${mapid}.exp.json`;
	let loadKGML;
	let up_reg_num = 0
	let dn_reg_num = 0

	org = settings_data[tc].org_type //default organism id type: ec or ko
	let mapxml = `kegg_info/kegg_pathway_kgml/${org}${mapid}.xml`;
	
	// updating cards
	$('#home-pathway-id').html(mapid)
	$('#home-timeseries-desc').html(settings_data[tc].desc)

	// Init pathway map
	// clean tooltipster and KEGG map
	$(`#${mapdiv} a`).remove();

	if ($("#map-image").length) {
		mapImg = $("#map-image")
	}
	else {
		mapImg = $("<img id='map-image'/>");
		$(`#${mapdiv}`).append(mapImg)
	}

	// render pathway map if the current one isn't the specified one
	if (mapImg.attr("alt") != mapid) {
		//loading background pathway map		
		mapImg.attr("src", `kegg_info/kegg_pathway_image/map${mapid}.png`);
		mapImg.attr("alt", mapid);
		mapImg.on("load", function () {
			let naturalWidth = $('#map-image')[0].naturalWidth;
			let naturalHeight = $('#map-image')[0].naturalHeight;
			//$(`#${mapdiv}`).width(naturalWidth);
			$(`#${mapdiv}`).height(naturalHeight);
			$('#map-image').width(naturalWidth);
			$('#map-image').height(naturalHeight);

			// Create a pathway info wrapper to show:
			// 1) pathway id and timeseries
			// 2) color-scale bar
			let pwy_info_wrapper_dom = $('<div class="main_title">');

			// color scale event
			$('#scalebar-min').on("change", function () {
				try {
					val = Number(this.value)
					if (val < scale_max_value) {
						scale_min_value = val
						drawMap(mapdiv, mapid, showicon, proj_dir, tc, conflict_handler)
					}
					else {
						alert("Min value must be less than max value.")
					}
				}
				catch (error) {
					console.error(error);
				}
			})

			$('#scalebar-max').on("change", function () {
				try {
					val = Number(this.value)
					if (val > scale_min_value) {
						scale_max_value = val
						drawMap(mapdiv, mapid, showicon, proj_dir, tc, conflict_handler)
					}
					else {
						alert("Max value must be greater than min value.")
					}
				}
				catch (error) {
					console.error(error);
				}
			})
		});

		// load KGML
		loadKGML = $.ajax({
			type: "get",
			url: mapxml,
			dataType: "xml",
			success: function (data) {
				kgml = data
			},
			error: function () {
				let popupdom = $('<div data-role="popup" id="popupDialog" data-overlay-theme="b" data-theme="b" data-dismissible="false" style="max-width:400px;">');
				let popupheader = $('<div data-role="header" data-theme="a">').append($('<h2>Pathway Not Available</h2>'));
				popupdom.append(popupheader);

				let popmain = $('<div role="main" class="ui-content">')
					.append($('<h3 class="ui-title">Global and overview pathways are not supported.</h3>'))
					.append($('<p>Press OK to bring you back.</p>'))
					.append($('<a href="#" class="ui-btn ui-corner-all ui-shadow ui-btn-inline ui-btn-b" data-rel="back">Ok</a>'));
				popupdom.append(popmain);
				popupdom.popup({
					afterclose: function (event, ui) {
						mapid = prev_mapid.pop();
						drawMap(mapdiv, mapid, showicon, proj_dir, tc, conflict_handler)
					}
				});
				//$("#"+mapdiv).append(popupdom);
				popupdom.popup('open');
			}
		});
	}

	//load expression/annotation json file
	$.ajax({
		type: "get",
		url: expjson,
		dataType: "json",
		success: function (annojson) {
			// Find all graphics object in KGML:
			//
			// Example XML entry:
			// <entry id="66" name="ec:2.7.1.2" type="enzyme" reaction="rn:R01600"
			// 	link="http://www.kegg.jp/dbget-bin/www_bget?2.7.1.2">
			// 	<graphics name="2.7.1.2" fgcolor="#000000" bgcolor="#BFBFFF"
			// 		 type="rectangle" x="233" y="312" width="46" height="17"/>
			// </entry>
			$.when(loadKGML).done(function () {
				$(kgml).find("graphics").each(function () {
					let entry_type = $(this).parent().attr("type");
					let graphic_type = $(this).attr("type");

					// SKIPPING any lines
					if (graphic_type == 'line') { return true; }

					// dealing with compund graphic
					if (entry_type == "compound") {
						let cid = $(this).attr("name");
						let url = `kegg_info/kegg_compound_image/${cid}.png`;
						let x = $(this).attr("x") - $(this).attr("width") / 2;
						let y = $(this).attr("y") - $(this).attr("height") / 2;
						let dom = `<a class='compound-area' href='${url}' target='new' title='cpd: ${cid}' style='left: ${x}px; top: ${y}px;'></a>`;
						let jdom = $(dom);
						
				
						let tooltipcontent = $('<div>');

						if (typeof (annojson[cid]) == 'undefined') {
							tooltipcontent
								.append($(`<span class="tag-label">${cid}</span>`))
								.append($(`<img src="${url}"/>`));
						}
						else {
							let idtag = $(`<span class="tag-label">${cid}</span>`);
							tooltipcontent.append(idtag);

							let tabledom = $('<table data-role="table" data-mode="reflow" class="gene-info ui-responsive">');
							let tbodydom = $('<tbody>');
							$('<tr>')
								.append($('<td>').html('Name'))
								.append($('<td>').html(annojson[cid].info.name))
								.appendTo(tbodydom);

							let pathwayTd = $('<td>');
							let pwys = annojson[cid].info.pathway.split(", ");
							$.each(pwys, function (idx, pwy) {
								$('<a data-ajax="false" style="margin-right:0.5em">')
									.html(pwy)
									.on("click", function () { if (pwy != mapid) { drawMap(mapdiv, pwy, showicon, proj_dir, tc, conflict_handler) } })
									.appendTo(pathwayTd);
							});

							$('<tr>')
								.append($('<td>').html('Pathway'))
								.append(pathwayTd)
								.appendTo(tbodydom);
							$('<tr>')
								.append($('<td>').html('Desc'))
								.append($('<td>').html(annojson[cid].info.name))
								.appendTo(tbodydom);
							$('<tr>')
								.append($('<td>').html('Formula'))
								.append($('<td>').html(`<img src="${url}"></img>`))
								.appendTo(tbodydom);

							//tabledom.table();
							tabledom.append(tbodydom);
							tooltipcontent.append(tabledom);

							// "C00334": {
							// 	 "FC_adt3456_WC_peptide": {
							// 		"4-aminobutyric acid": {
							// 			"diff": 1.558351848,
							// 			"pvalue": 0
							// 		}
							// 	  },
							// 	  "info": {
							// 		"definition": "",
							// 		"formula": "C4H9NO2",
							// 		"name": "GABA",
							// 		"pathway": "00250, 00330, 00410"
							// 	  }
							// }

							if ($(annojson[cid]).length) {
								$.each(annojson[cid], function (type, cpd_exp) {
									if ( type!="info" ) {
										let cnt = Object.keys(annojson[cid][type]).length
										tooltipcontent.append($('<span>').html(`${type} (${cnt})`));

										let tabledom = $('<table data-role="table" data-mode="reflow" class="gene-info ui-responsive">');
										let theaddom = $('<thead>');

										$('<tr>').append($('<th>').html('Name'))
											.append($('<th>').html('Difference'))
											//.append( $('<th>').html('P-value') )
											.appendTo(theaddom);
											tabledom.append(theaddom);

										let tbodydom = $('<tbody>');
										$.each(cpd_exp, function (cpd_name, exp) {	
											$('<tr>').append($('<td>').html(cpd_name))
												.append($('<td>').html(exp.diff))
												.appendTo(tbodydom);
										})
										tabledom.append(tbodydom);

										tooltipcontent.append(tabledom);
									}
								})
							}
						}
						jdom.tooltipster({ content: tooltipcontent, arrow: false, offsetX: 4, offsetY: 20, position: 'right', interactive: true });
						jdom.appendTo($(`#${mapdiv}`));
					}
					// dealing with enzyme and ortholog graphics
					else if (entry_type == "enzyme" || entry_type == "ortholog") {
						let url = $(this).parent().attr("link");
						let name = $(this).parent().attr("name");
						let w = Number($(this).attr("width")) + 2
						let h = Number($(this).attr("height")) + 2
						let x = $(this).attr("x") - 1 - w / 2;
						let y = $(this).attr("y") - 2 - h / 2;
						let w_block = w / types.length

						//Retrieve the ids of entries (ec or ko) having expression data
						let regex = new RegExp(org + ":", "g")
						let idstring = name.replace(regex, "");
						let idarray = idstring.split(" ");
						let ids = $.map(idarray, function (id, i) {
							if (typeof (annojson[id]) != 'undefined') {
								return id;
							}
						});

						// Each enzyme has a wrapper-block that holds available expression block
						// and provide tooltips
						let dom = `<a class='enzyme-area' alt='${name}' href='${url}' target='new' title='${name}'></a>`;
						let ec_wrapper_dom = $(dom);
						ec_wrapper_dom.css("left", x + "px");
						ec_wrapper_dom.css("top", y + "px");
						ec_wrapper_dom.css("width", w + "px");
						ec_wrapper_dom.css("height", h + "px");
						ec_wrapper_dom.tooltipster({ interactive: true });
						ec_wrapper_dom.appendTo($(`#${mapdiv}`));

						// Iterates enzymes that have expression data.
						$.each(ids, function (index, id) {
							// Iterates all expression types for each enzyme
							// Generate an individual block for each expression type.
							// 1) create a tooltip content
							// 2) creating a div and filling a color reflecting the expression level
							// 3) add the number icon

							// adding KEGG enzyme information to the tooltip content
							let tooltipcontent = $('<div>');

							let idtag = $(`<span class="tag-label">${org}:${id}</span>`);
							idtag.on("click", function () {
								$(`#${mapdiv}`).find("a.enzyme-area.glow").removeClass("glow");
								$(`#${mapdiv}`).find(`a.enzyme-area[alt*='${id}']`).addClass("glow");
							});

							tooltipcontent.append(idtag);
							let tabledom = $('<table class="gene-info ui-responsive">');
							let tbodydom = $('<tbody>');
							$('<tr>')
								.append($('<td>').html('Name'))
								.append($('<td>').html(annojson[id].info.name))
								.appendTo(tbodydom);

							let pathwayTd = $('<td>');
							let pwys = annojson[id].info.pathway.split(", ");
							$.each(pwys, function (idx, pwy) {
								$('<a data-ajax="false" style="margin-right:0.5em">')
									.html(pwy)
									.on("click", function () { if (pwy != mapid) { drawMap(mapdiv, pwy, showicon, proj_dir, tc, conflict_handler) } })
									.appendTo(pathwayTd);
							});

							$('<tr>')
								.append($('<td>').html('Pathway'))
								.append(pathwayTd)
								.appendTo(tbodydom);
							$('<tr>')
								.append($('<td>').html('Desc'))
								.append($('<td>').html(annojson[id].info.definition))
								.appendTo(tbodydom);
							
							//tabledom.table();
							tabledom.append(tbodydom);
							tooltipcontent.append(tabledom);

							// Interates all expression types, adding following objects:
							// 1) a block filling with color
							// 2) counter icon
							// 3) table for all expression data

							$.each(types, function (index, type) {
								// add a block of expression type and set to absolute coordinate of the wrapper
								let ex = w_block * index;
								let ey = 1;
								let block = $('<div class="type-block">')
								block.css("left", ex + "px");
								block.css("top", ey + "px");
								block.css("width", w_block + 1 + "px");
								block.css("height", (h + 1) + "px");

								// add counter icon
								if (typeof (annojson[id][type]) != "undefined" && Object.keys(annojson[id][type]).length >= showicon) {
									let ix = ex + w_block - 6;
									// for the first type, put the counter icon the left top corner.
									// Otherwise, put the counter icon to the right top corner.
									if (index == 0) { ix = -6 }
									let iy = -8;
									counterIcon = $('<span class="badge badge-primary gene-number-icon">').html(0)
									let num = counterIcon.html();
									let tolnum = Number(num) + Object.keys(annojson[id][type]).length;
									counterIcon.html(tolnum);
									counterIcon.css("left", ix + "px");
									counterIcon.css("top", iy + "px");

									// determining if there is a conflict of up- and down-regulation
									let sign = 0
									$.each(annojson[id][type], function (gene, ginfo) {
										if (!sign) {
											sign = Math.sign(ginfo.diff)
										}
										else {
											sign_current = Math.sign(ginfo.diff)
											if (sign_current != sign) {
												counterIcon.removeClass("badge-primary");
												counterIcon.addClass("badge-warning");
												return
											}
										}
									});

									counterIcon.appendTo(ec_wrapper_dom)
								}

								// add expression data
								if ($(annojson[id][type]).length) {
									tooltipcontent.append($('<span>').html(`${type} (${Object.keys(annojson[id][type]).length})`));

									let tabledom = $('<table data-role="table" data-mode="reflow" class="gene-info ui-responsive">');
									let theaddom = $('<thead>');
									$('<tr>').append($('<th>').html('Gene'))
										//.append( $('<th>').html('P-value') )
										.append($('<th>').html('Difference'))
										.appendTo(theaddom);

									let display_exp_lvl;
									let max_exp_lvl = 0;
									let tbodydom = $('<tbody>');
									$.each(annojson[id][type], function (gene, ginfo) {
										let diff = Number(ginfo.diff)
										let url_gene = `<a href="https://www.ncbi.nlm.nih.gov/gene/?term=${gene}" target="_new">${gene}</a>`;
										
										// adding Gene records to the tooltip tables
										$('<tr>').append($('<td>').html(url_gene))
											//.append( $('<td>').html( ginfo.pvalue ) )
											.append($('<td>').html(diff))
											.appendTo(tbodydom);

										// counting up- or down-regulation genes
										if ( diff > 0 ){
											up_reg_num ++;
										}
										else{
											dn_reg_num ++;
										}

										// Filling block with the color reflecting the expression level.
										// pos-max
										// neg-min
										// abs-max (default)
										if ( Object.keys(annojson[id][type]).length > 1 ){
											// get the max absolute level
											if (Math.abs(diff) >= max_exp_lvl) {
												max_exp_lvl = Math.abs(diff);
											}

											if (display_exp_lvl==undefined){
												display_exp_lvl = diff;
											}

											if (conflict_handler == 'pos-max'){
												if (diff > 0 && Math.abs(diff) >= display_exp_lvl) {
													display_exp_lvl = diff
												}
											}
											else if (conflict_handler == 'neg-min'){
												if (diff < 0 && Math.abs(diff) <= display_exp_lvl) {
													display_exp_lvl = diff
												}
											}
										}
										else {
											display_exp_lvl = diff
										}

										if ( !display_exp_lvl ){
											display_exp_lvl = max_exp_lvl
										}

										block.css("background-color", exp_color.get_rgb(display_exp_lvl));
									});

									//tabledom.table();
									tabledom.append(theaddom);
									tabledom.append(tbodydom);
									tooltipcontent.append(tabledom);
								}

								ec_wrapper_dom.append(block)
							})

							// A EC number tag
							let dom = `<div><div>${id}</div></div>`;
							let ec_tag_dom = $(dom);
							ec_tag_dom.addClass("enzyme-area-number-tag");
							ec_tag_dom.css("top", "1px");
							ec_tag_dom.css("width", w+1 + "px");
							ec_tag_dom.css("height", h+1 + "px");
							ec_wrapper_dom.append(ec_tag_dom)

							if (ids.length && is_global_overview_map(mapid)==false ) {
								ec_wrapper_dom.tooltipster('destroy');
								ec_wrapper_dom.tooltipster({ content: tooltipcontent, arrow: false, interactive: true, offsetY: -100, position: 'right' });
							}
						});

						// updating cards
						$('#home-dn-reg-num').html(dn_reg_num)
						$('#home-up-reg-num').html(up_reg_num)
					}
					//dealing with maps graphics //skip the title block of current map
					else if (entry_type == "map" && !$(this).attr("name").startsWith("TITLE")) {
						let name = $(this).attr("name");
						let url = $(this).parent().attr("link");
						let entry_name = $(this).parent().attr("name");
						let mapid = entry_name.replace("path:" + org, "");
						let width = $(this).attr("width")
						let height = Number($(this).attr("height")) + 2
						let x = $(this).attr("x") - width / 2;
						let y = $(this).attr("y") - height / 2;

						let jdom = $("<a class='map-area' title='" + name + "' style='left:" + x + "px;top:" + y + "px;width:" + width + "px;height:" + height + "px;'></a>");
						let tooltipcontent = $('<div>');

						if ($(`#pathway-selector option[value="${mapid}"]`).length) {
							jdom.on("click", function () { $('#pathway-selector').val(mapid).change() })
							tooltipcontent
								.append($(`<span class="tag-label">${mapid}: ${name}</span>`))
								.append($(`<img src="kegg_info/kegg_pathway_image/map${mapid}.png" style="width: 500px; height: auto"></img>`));
						}
						else {
							tooltipcontent
								.append($('<span class="tag-label">' + mapid + ": " + name + '</span>'))
								.append($('<div>Not available</div>'));
						}

						jdom.appendTo($(`#${mapdiv}`));
						jdom.tooltipster({ content: tooltipcontent, arrow: false, interactive: true, offsetY: -100, position: 'right' });
					}
				});
			});
		},
		error: function () {
			//alert("ERROR: Failed to read json file from " + expjson + ".");
		},
	});

	// add icons for latest used maps
	if($(`#prev_maps > button[data-value='${mapid}']`).length == 0){
		// remove the first map icon if it's already 5 of them
		if( $(`#prev_maps > button`).length == 5 ){
			$(`#prev_maps > button`).first().remove()
		}
		let map_icon = $(`<button type="button" class="btn-sm btn-secondary" data-value="${mapid}">`)
		map_icon.html(mapid+" ")
		map_icon.on('click', function(){
			let id = $(this).attr('data-value')
			$('#pathway-selector').selectpicker('val', id);
			let [fid, t, hm] = _ctrl_params()
			drawMap("keggmap", id, showicon, proj_dir, t, hm);	
		})
		let close_icon = $('<i class="fas fa-times-circle">')
		close_icon.on("click", function(){
			$(this).parent().remove();
		})
		close_icon.appendTo(map_icon)
		map_icon.appendTo($('#prev_maps'))
	}

	// update pie chart
	anno_pie_chart(gene_map_analysis_data[mapid]['ec_stats']);
}

function GetURLParameter(sParam) {
	let sPageURL = window.location.search.substring(1);
	let sURLVariables = sPageURL.split('&');
	for (let i = 0; i < sURLVariables.length; i++) {
		let sParameterName = sURLVariables[i].split('=');
		if (sParameterName[0] == sParam) {
			return sParameterName[1];
		}
	}
}