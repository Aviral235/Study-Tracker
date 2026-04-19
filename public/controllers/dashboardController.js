app.controller('dashboardController', ['$scope', 'apiService', '$location', '$routeParams', function($scope, apiService, $location, $routeParams) {
    if (!$scope.isLoggedIn()) {
        $location.path('/login');
        return;
    }

    // Theme-Aware Chart Colors
    var isDark = true;
    if ($scope.user && $scope.user.preferences) {
        isDark = $scope.user.preferences.darkMode !== false;
    }

    var chartFontColor = isDark ? '#94a3b8' : '#1A202C';
    var chartGridColor = isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.05)';
    var chartZeroLine = isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)';

    // Chart.js Global Config
    Chart.defaults.global.animation = {
        duration: 1800,
        easing: 'easeOutBounce'
    };
    Chart.defaults.global.defaultFontFamily = "'Poppins', 'Inter', sans-serif";
    Chart.defaults.global.defaultFontColor = chartFontColor;

    $scope.tracks = [];
    $scope.activeTrack = null;
    $scope.courses = [];
    $scope.stats = null;
    $scope.loading = true;

    // Doughnut Chart
    $scope.pieLabels = ['To-Do', 'In Progress', 'Mastered'];
    $scope.pieData = [];
    $scope.pieColors = ['#f59e0b', '#22d3ee', '#10b981'];
    $scope.pieOptions = {
        legend: { 
            display: true, 
            labels: { 
                fontColor: chartFontColor, 
                fontSize: 12, 
                padding: 16 
            } 
        },
        cutoutPercentage: 65
    };

    // Bar Chart
    $scope.barLabels = [];
    $scope.barData = [];
    $scope.barColors = [{
        backgroundColor: isDark ? 'rgba(108, 92, 231, 0.6)' : 'rgba(74, 20, 140, 0.7)',
        borderColor: isDark ? 'rgba(108, 92, 231, 1)' : 'rgba(74, 20, 140, 1)',
        borderWidth: 2,
        hoverBackgroundColor: isDark ? 'rgba(108, 92, 231, 0.85)' : 'rgba(74, 20, 140, 0.9)',
        hoverBorderColor: isDark ? '#a78bfa' : '#4A148C'
    }];
    $scope.barOptions = {
        legend: { display: false },
        scales: {
            yAxes: [{
                ticks: {
                    beginAtZero: true,
                    max: 100,
                    fontColor: chartFontColor,
                    fontSize: 11
                },
                gridLines: {
                    color: chartGridColor,
                    zeroLineColor: chartZeroLine
                }
            }],
            xAxes: [{
                ticks: {
                    fontColor: chartFontColor,
                    fontSize: 11
                },
                gridLines: {
                    color: isDark ? 'rgba(255, 255, 255, 0.03)' : 'rgba(0, 0, 0, 0.03)'
                }
            }]
        },
        tooltips: {
            backgroundColor: isDark ? 'rgba(10, 10, 30, 0.9)' : 'rgba(255, 255, 255, 0.95)',
            titleFontColor: isDark ? '#fff' : '#1A202C',
            bodyFontColor: isDark ? '#fff' : '#1A202C',
            titleFontFamily: "'Poppins', sans-serif",
            bodyFontFamily: "'Inter', sans-serif",
            borderColor: isDark ? 'rgba(108, 92, 231, 0.3)' : 'rgba(74, 20, 140, 0.3)',
            borderWidth: 1,
            cornerRadius: 8,
            callbacks: {
                label: function(item) { return item.yLabel + '% mastered'; }
            }
        }
    };

    // Load all tracks then select initial
    $scope.init = function() {
        apiService.getTracks().then(function(res) {
            $scope.tracks = res.data;

            // If no tracks exist, show empty state
            if ($scope.tracks.length === 0) {
                $scope.loading = false;
                return;
            }

            // Check if URL has a track param
            var urlTrackId = $location.search().track;
            if (urlTrackId) {
                var found = $scope.tracks.find(function(t) { return t._id === urlTrackId; });
                if (found) {
                    $scope.switchTrack(found);
                    return;
                }
            }

            // Default to first track
            if ($scope.tracks.length > 0) {
                $scope.switchTrack($scope.tracks[0]);
            }
        });
    };

    $scope.switchTrack = function(track) {
        $scope.activeTrack = track;
        $scope.loading = true;
        $location.search('track', track._id);

        // Load track-scoped stats
        apiService.getDashboardStats(track._id).then(function(res) {
            $scope.stats = res.data;
            $scope.pieData = [
                $scope.stats.statusCounts['To-Do'] || 0,
                $scope.stats.statusCounts['In Progress'] || 0,
                $scope.stats.statusCounts['Mastered'] || 0
            ];

            $scope.barLabels = $scope.stats.courseProgressData.map(function(c) {
                return c.title.length > 18 ? c.title.substring(0, 18) + '…' : c.title;
            });
            $scope.barData = [$scope.stats.courseProgressData.map(function(c) { return c.progress; })];
        });

        // Load track-scoped courses
        apiService.getCourses(track._id).then(function(res) {
            $scope.courses = res.data;
            $scope.loading = false;
        });
    };

    $scope.openVault = function(courseId) {
        $location.path('/vault/' + courseId);
    };

    $scope.getSinceHours = function(dateString) {
        var diff = Date.now() - new Date(dateString).getTime();
        var h = Math.floor(diff / (1000 * 60 * 60));
        return h < 24 ? h + 'h ago' : Math.floor(h/24) + 'd ago';
    };

    // New Course Modal
    $scope.newCourse = {};
    $scope.showNewCourseModal = function() {
        $scope.newCourse = { track: $scope.activeTrack._id };
        var modalEl = document.getElementById('newCourseModal');
        var modal = bootstrap.Modal.getInstance(modalEl) || new bootstrap.Modal(modalEl);
        modal.show();
    };

    $scope.createCourse = function() {
        if (!$scope.newCourse.title) return;
        apiService.createCourse($scope.newCourse).then(function(res) {
            $scope.courses.push(res.data);
            var modal = bootstrap.Modal.getInstance(document.getElementById('newCourseModal'));
            modal.hide();
            $scope.newCourse = {};
        });
    };

    $scope.init();

    // -------- TRACKS CRUD --------
    $scope.trackFormData = {};
    $scope.trackModalMode = 'new';

    $scope.openNewTrackModal = function() {
        $scope.trackFormData = { title: '', icon: 'fa-layer-group', color: '#6c5ce7' };
        $scope.trackModalTitle = 'Create New Track';
        $scope.trackModalMode = 'new';
        var modalEl = document.getElementById('trackModal');
        var modal = bootstrap.Modal.getInstance(modalEl) || new bootstrap.Modal(modalEl);
        modal.show();
    };

    $scope.openEditTrackModal = function(track) {
        $scope.trackFormData = angular.copy(track);
        $scope.trackModalTitle = 'Edit Track';
        $scope.trackModalMode = 'edit';
        var modalEl = document.getElementById('trackModal');
        var modal = bootstrap.Modal.getInstance(modalEl) || new bootstrap.Modal(modalEl);
        modal.show();
    };

    $scope.saveTrack = function() {
        if ($scope.trackModalMode === 'new') {
            apiService.createTrack($scope.trackFormData).then(function(res) {
                var modal = bootstrap.Modal.getInstance(document.getElementById('trackModal'));
                modal.hide();
                $scope.init();
            });
        } else {
            apiService.updateTrack($scope.trackFormData._id, $scope.trackFormData).then(function(res) {
                var modal = bootstrap.Modal.getInstance(document.getElementById('trackModal'));
                modal.hide();
                $scope.init();
            });
        }
    };

    $scope.deleteTrack = function(trackId) {
        if (confirm('Are you strictly sure? All courses inside this track will be permanently deleted!')) {
            apiService.deleteTrack(trackId).then(function() {
                $location.search('track', null);
                $scope.init();
            });
        }
    };
}]);
