app.service('authService', ['$http', '$window', function($http, $window) {
    var apiUrl = '/api/auth';

    this.register = function(user) {
        return $http.post(apiUrl + '/register', user);
    };

    this.login = function(credentials) {
        return $http.post(apiUrl + '/login', credentials).then(function(res) {
            $window.localStorage.setItem('token', res.data.token);
            $window.localStorage.setItem('user', JSON.stringify(res.data.user));
            return res;
        });
    };

    this.googleAuth = function(token) {
        return $http.post(apiUrl + '/google', { token: token }).then(function(res) {
            $window.localStorage.setItem('token', res.data.token);
            $window.localStorage.setItem('user', JSON.stringify(res.data.user));
            return res;
        });
    };

    this.logout = function() {
        $window.localStorage.removeItem('token');
        $window.localStorage.removeItem('user');
    };

    this.isLoggedIn = function() {
        return !!$window.localStorage.getItem('token');
    };

    this.getUser = function() {
        var user = $window.localStorage.getItem('user');
        if (user) {
            return JSON.parse(user);
        }
        return null;
    };

    this.setUser = function(user) {
        $window.localStorage.setItem('user', JSON.stringify(user));
    };
}]);
