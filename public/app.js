var app = angular.module('studyTracker', ['ngRoute', 'chart.js']);

app.config(['$routeProvider', '$httpProvider', 'ChartJsProvider', function($routeProvider, $httpProvider, ChartJsProvider) {
    ChartJsProvider.setOptions({
        colors: ['#6366f1', '#ec4899', '#8b5cf6', '#10b981', '#f59e0b', '#3b82f6'],
        responsive: true
    });

    $routeProvider
        .when('/login', { templateUrl: 'views/login.html', controller: 'authController' })
        .when('/register', { templateUrl: 'views/register.html', controller: 'authController' })
        .when('/dashboard', { templateUrl: 'views/dashboard.html', controller: 'dashboardController' })
        .when('/vault/:courseId', { templateUrl: 'views/vault.html', controller: 'vaultController' })
        .when('/planner', { templateUrl: 'views/planner.html', controller: 'plannerController' })
        .when('/analytics', { templateUrl: 'views/analytics.html', controller: 'analyticsController' })
        .when('/library', { templateUrl: 'views/library.html', controller: 'libraryController' })
        .when('/profile', { templateUrl: 'views/profile.html', controller: 'profileController' })
        .when('/settings', { templateUrl: 'views/settings.html', controller: 'settingsController' })
        .otherwise({ redirectTo: '/dashboard' });

    $httpProvider.interceptors.push('authInterceptor');
}]);

app.factory('authInterceptor', ['$q', '$location', '$window', function($q, $location, $window) {
    return {
        request: function(config) {
            config.headers = config.headers || {};
            if ($window.localStorage.getItem('token')) {
                config.headers.Authorization = 'Bearer ' + $window.localStorage.getItem('token');
            }
            return config;
        },
        responseError: function(response) {
            if (response.status === 401 || response.status === 403) {
                $location.path('/login');
                $window.localStorage.removeItem('token');
                $window.localStorage.removeItem('user');
            }
            return $q.reject(response);
        }
    };
}]);

app.controller('mainController', ['$scope', 'authService', 'apiService', '$location', function($scope, authService, apiService, $location) {
    $scope.sidebarTracks = [];

    $scope.isLoggedIn = function() {
        return authService.isLoggedIn();
    };

    $scope.logout = function() {
        authService.logout();
        $scope.sidebarTracks = [];
        $scope.user = {};
        $location.path('/login');
    };

    $scope.user = authService.getUser() || {};

    $scope.syncUser = function() {
        if ($scope.isLoggedIn()) {
            apiService.getUserInfo().then(function(res) {
                if ($scope.user.id && $scope.user.id !== res.data.id) {
                    $scope.sidebarTracks = []; // Token changed to a different user, clear stale data
                }
                $scope.user = res.data;
                authService.setUser(res.data);
            });
        }
    };

    $scope.loadSidebarTracks = function() {
        if ($scope.isLoggedIn()) {
            apiService.getTracks().then(function(res) {
                $scope.sidebarTracks = res.data;
            });
        }
    };

    // Initial Sync
    $scope.syncUser();

    $scope.goToDashboardTrack = function(trackId) {
        $location.path('/dashboard').search('track', trackId);
    };

    $scope.$on('$routeChangeSuccess', function() {
        $scope.currentPath = $location.path();
        if($scope.isLoggedIn()){
            $scope.syncUser(); 
            $scope.loadSidebarTracks(); // Always ensure tracks match current user session
        }
    });
}]);

// Client-side route guard
app.run(['$rootScope', '$location', 'authService', function($rootScope, $location, authService) {
    $rootScope.$on('$routeChangeStart', function(event, next, current) {
        var restrictedPages = ['/dashboard', '/vault', '/profile', '/settings', '/planner', '/analytics', '/library'];
        var path = next && next.originalPath ? next.originalPath : $location.path();
        
        var isRestricted = false;
        for (var i = 0; i < restrictedPages.length; i++) {
            if (path.indexOf(restrictedPages[i]) === 0) {
                isRestricted = true;
                break;
            }
        }

        var isAuthPage = path === '/login' || path === '/register';

        if (isRestricted && !authService.isLoggedIn()) {
            $location.path('/login');
        } else if (isAuthPage && authService.isLoggedIn()) {
            $location.path('/dashboard');
        }
    });
}]);
