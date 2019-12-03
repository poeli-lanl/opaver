let pie_col_gen = d3.scaleOrdinal(d3.schemePastel1);
let pie_colors = []

for (i = 0; i < 10; i++) {
    pie_colors.push(pie_col_gen(i))
}

// Set new default font family and font color to mimic Bootstrap's default styling
pie_chart_data = {
    labels: ["EC1"],
    datasets: [{
      data: [55],
      backgroundColor: pie_colors[0]
    }]
}

// Pie Chart Example
var ctx = document.getElementById("myPieChart");
var myPieChart = new Chart(ctx, {
  type: 'doughnut',
  data: pie_chart_data,
  options: {
    maintainAspectRatio: false,
    tooltips: {
      backgroundColor: "rgb(255,255,255)",
      bodyFontColor: "#858796",
      borderColor: '#dddfeb',
      borderWidth: 1,
      xPadding: 15,
      yPadding: 15,
      displayColors: true,
      caretPadding: 10,
    },
    legend: {
      display: true,
      position: 'bottom'
    },
    cutoutPercentage: 70,
  },
});

function anno_pie_chart(ec_cate){
    myPieChart.data.labels = Object.keys(ec_cate)
    myPieChart.data.datasets[0].data = Object.values(ec_cate)
    myPieChart.data.datasets[0].backgroundColor = pie_colors.slice(0, Object.keys(ec_cate).length)
    myPieChart.update()
}
