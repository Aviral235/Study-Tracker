app.controller('profileController', ['$scope', 'apiService', function($scope, apiService) {
    $scope.profileForm = {};

    $scope.openEditModal = function() {
        $scope.profileForm = angular.copy($scope.user || {});
    };

    // Watch for auth user updates since it's global inside mainController
    $scope.$watch('user', function(newVal) {
        if (newVal) {
            $scope.profileForm = angular.copy(newVal);
        }
    });

    $scope.saveProfile = function() {
        apiService.updateProfile($scope.profileForm).then(function(res) {
            var modal = bootstrap.Modal.getInstance(document.getElementById('editProfileModal'));
            modal.hide();
            // Update global user
            Object.assign($scope.user, res.data);
        }).catch(function(err) {
            console.error('Error saving profile', err);
            var msg = (err.data && err.data.message) || err.data || 'Unknown error occurred';
            alert('Failed to save profile: ' + msg);
        });
    };
}]);
