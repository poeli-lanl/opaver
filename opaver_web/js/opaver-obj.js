class conflictHandler {
	// Filling block with the color reflecting the expression level.

	constructor(hm) {
		// hm can be one of these:
		// pos-max, neg-min, abs-max (default)
		this.hm = hm;
		this.values = [];
	}

	add_value(val) {
		this.values.push(Number(val))
	}

	resolve() {
		let display_exp_lvl;
		let absmax_exp_lvl = 0;
		let hm = this.hm;

		if (this.values.length > 1) {
			$.each(this.values, function (idx, diff) {
				// Need to maintain the max abs(diff) value, no matter which handling method is chosen.
				// When values do not have conflicts, the max abs(diff) will be used.
				if (Math.abs(diff) >= Math.abs(absmax_exp_lvl)) {
					absmax_exp_lvl = diff
				}

				if (hm == 'pos-max' && diff >= 0) {
					if (display_exp_lvl == undefined) {
						display_exp_lvl = diff
					}
					if (diff > display_exp_lvl) {
						display_exp_lvl = diff
					}
				}
				else if (hm == 'neg-min' && diff <= 0) {
					if (display_exp_lvl == undefined) {
						display_exp_lvl = diff
					}
					if (diff < display_exp_lvl) {
						display_exp_lvl = diff
					}
				}
			})

			if (display_exp_lvl == undefined) {
				display_exp_lvl = absmax_exp_lvl
			}
			return display_exp_lvl
		}
		else {
			return this.values[0]
		}
	}
}

class expColor {
	//class for generate color based on colorscale

	constructor(min_fold, max_fold, interpolate = "RdYlGn-i") {
		this.min_fold = min_fold;
		this.max_fold = max_fold;
		this.inverse = false
		this.image = "";
		switch (interpolate) {
			case "RdYlGn":
				this.interpolate = (function (t) { return d3.interpolateRdYlGn(t) })
				this.image = "images/RdYlGn.png"
				break;
			case "RdYlGn-i":
				this.inverse = true
				this.interpolate = (function (t) { return d3.interpolateRdYlGn(t) })
				this.image = "images/RdYlGn-inverse.png"
				break;
			case "RdYlBu":
				this.interpolate = (function (t) { return d3.interpolateRdYlBu(t) })
				this.image = "images/RdYlBu.png"
				break;
			case "RdYlBu-i":
				this.inverse = true
				this.interpolate = (function (t) { return d3.interpolateRdYlBu(t) })
				this.image = "images/RdYlBu-inverse.png"
				break;
			default:
				this.inverse = true
				this.interpolate = (function (t) { return d3.interpolateRdYlGn(t) })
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