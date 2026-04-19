app.controller('analyticsController', ['$scope', 'apiService', function($scope, apiService) {
    $scope.loading = true;
    $scope.summary = {};
    $scope.error = null;

    // Chart Instance Registry
    const charts = {};

    $scope.loadAnalytics = function() {
        $scope.loading = true;
        $scope.error = null;
        
        apiService.getAnalyticsSummary().then(function(res) {
            // STRICT DEBUG LOG
            console.log("✅ Analytics Data Fetched:", res.data);

            if (!res.data || !res.data.skillData) {
                console.error("❌ Analytics: DATA NOT LOADED", res.data);
                $scope.error = "Data failed to load — check backend context";
                return;
            }

            $scope.summary = res.data;
            
            // 1. Radar Chart (skillData)
            $scope.radarLabels = res.data.skillData.labels;
            $scope.radarData = [res.data.skillData.values];

            // 2. Bar Chart (dailyActivity - 30 DAYS)
            const labels = [];
            const data = [];
            const activityMap = {};
            if (res.data.dailyActivity) {
                res.data.dailyActivity.forEach(item => { activityMap[item._id] = item.count; });
            }

            for (let i = 29; i >= 0; i--) {
                const date = new Date();
                date.setDate(date.getDate() - i);
                const dateStr = date.toISOString().split('T')[0];
                labels.push(date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }));
                data.push(activityMap[dateStr] || 0);
            }

            $scope.barLabels = labels;
            $scope.barData = [data];

            // FORCE CHART RE-RENDER (STRICT Requirement)
            if (window.myRadarChart) window.myRadarChart.destroy();
            if (window.myBarChart) window.myBarChart.destroy();

            $scope.loading = false;
        }).catch(function(err) {
            console.error("❌ Analytics API Error:", err);
            $scope.error = "Data failed to load — check backend connectivity";
            $scope.loading = false;
        });
    };

    // Radar Chart Options
    $scope.radarOptions = {
        scale: {
            gridLines: { color: 'rgba(128, 128, 128, 0.1)' },
            angleLines: { color: 'rgba(128, 128, 128, 0.15)' },
            ticks: { display: false, max: 100, min: 0, stepSize: 20 },
            pointLabels: { fontColor: '#94a3b8', fontSize: 11 }
        },
        maintainAspectRatio: false,
        legend: { display: false },
        tooltips: {
            backgroundColor: 'rgba(15, 23, 42, 0.9)',
            titleFontColor: '#38bdf8',
            borderColor: 'rgba(56, 189, 248, 0.2)',
            borderWidth: 1
        }
    };

    // Bar Chart Options (Activity)
    $scope.barOptions = {
        scales: {
            xAxes: [{
                gridLines: { display: false },
                ticks: { fontColor: '#64748b', fontSize: 10 }
            }],
            yAxes: [{
                gridLines: { color: 'rgba(128, 128, 128, 0.1)' },
                ticks: { fontColor: '#64748b', fontSize: 10, stepSize: 1, beginAtZero: true }
            }]
        },
        maintainAspectRatio: false,
        legend: { display: false },
        tooltips: {
            backgroundColor: 'rgba(15, 23, 42, 0.9)',
            titleFontColor: '#10b981',
            borderColor: 'rgba(16, 185, 129, 0.2)',
            borderWidth: 1
        }
    };

    $scope.loadAnalytics();
}]);
