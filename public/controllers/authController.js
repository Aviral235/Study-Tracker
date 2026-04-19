app.controller('authController', ['$scope', 'authService', '$location', '$window', '$http', function($scope, authService, $location, $window, $http) {
    $scope.credentials = {};
    $scope.user = {};
    $scope.error = '';
    $scope.success = '';
    $scope.loading = false;

    $scope.login = function() {
        $scope.error = '';
        $scope.loading = true;
        authService.login($scope.credentials).then(function(res) {
            $scope.loading = false;
            $location.path('/dashboard');
        }).catch(function(err) {
            $scope.loading = false;
            $scope.error = (err.data && err.data.message) ? err.data.message : 'Login failed. Please try again.';
        });
    };

    $scope.register = function() {
        $scope.error = '';
        $scope.success = '';
        $scope.loading = true;
        authService.register($scope.user).then(function(res) {
            $scope.loading = false;
            $scope.success = 'Account created! Your dashboard has been seeded with sample data. Redirecting...';
            // Auto-login after registration
            if (res.data.token) {
                $window.localStorage.setItem('token', res.data.token);
                $window.localStorage.setItem('user', JSON.stringify(res.data.user));
                $location.path('/dashboard');
            }
        }).catch(function(err) {
            $scope.loading = false;
            $scope.error = (err.data && err.data.message) ? err.data.message : 'Registration failed.';
        });
    };

    // --- Unified Google Auth Logic ---
    
    // Global callback for Google GIS (must be on window)
    $window.handleGoogleResponse = function(response) {
        $scope.$apply(function() {
            $scope.loading = true;
            $scope.error = '';
            authService.googleAuth(response.credential).then(function(res) {
                $scope.loading = false;
                $location.path('/dashboard');
            }).catch(function(err) {
                $scope.loading = false;
                $scope.error = (err.data && err.data.message) ? err.data.message : 'Google authentication failed.';
            });
        });
    };

    function initGoogleAuth() {
        // Fetch client ID from protected config endpoint
        $http.get('/api/auth/config/google').then(function(res) {
            const clientId = res.data.clientId;
            if (!clientId || clientId.includes('your_client_id')) {
                console.warn('Google Client ID not configured in .env');
                return;
            }

            if (!$window.google) {
                setTimeout(initGoogleAuth, 100);
                return;
            }

            google.accounts.id.initialize({
                client_id: clientId,
                callback: $window.handleGoogleResponse,
                auto_select: false,
                cancel_on_tap_outside: true
            });

            const btnContainer = document.getElementById('googleBtn');
            if (btnContainer) {
                google.accounts.id.renderButton(btnContainer, {
                    theme: 'outline',
                    size: 'large',
                    width: 280,
                    text: 'continue_with',
                    shape: 'pill'
                });
            }
            
            // Enable One Tap
            google.accounts.id.prompt();
        }).catch(function(err) {
            console.error('Failed to fetch Google Auth config');
        });
    }

    // Initialize after a short delay to ensure DOM is ready
    setTimeout(initGoogleAuth, 500);
}]);
