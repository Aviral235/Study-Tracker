app.controller('settingsController', ['$scope', 'apiService', '$location', function($scope, apiService, $location) {
    if (!$scope.isLoggedIn()) {
        $location.path('/login');
        return;
    }

    $scope.updateSettings = function() {
        apiService.updatePreferences($scope.user.preferences).then(function(res) {
            console.log('Preferences updated successfully:', res.data.preferences);
            $scope.syncUser(); // Trigger global sync
        }).catch(function(err) {
            console.error('Failed to update preferences', err);
            alert('Settings failed to save: ' + (err.data.message || 'Server error.'));
        });
    };

    $scope.triggerAccountDeletion = function() {
        if (confirm('CRITICAL WARNING: Are you absolutely sure you want to permanently erase your entire account, all tracks, courses, and topic history? This CANNOT be undone!')) {
            var finalConfirm = prompt('Type "DELETE" to confirm your account destruction.');
            if (finalConfirm === 'DELETE') {
                apiService.deleteAccount().then(function() {
                    alert('Your account has been successfully deleted.');
                    $scope.logout();
                }).catch(function(err) {
                    console.error('Failed to delete account', err);
                    alert('Error: ' + (err.data.message || 'Server failure.'));
                });
            }
        }
    };
}]);
