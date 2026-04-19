app.controller('plannerController', ['$scope', 'apiService', function($scope, apiService) {
    $scope.loading = true;
    $scope.tasks = [];
    $scope.reviewQueue = [];
    $scope.stats = { total: 0, completedToday: 0, pending: 0 };
    $scope.error = null;

    $scope.loadPlanner = function() {
        $scope.loading = true;
        $scope.error = null;
        apiService.getPlannerTasks().then(function(res) {
            // STRICT DEBUG LOG
            console.log("✅ Planner Data Fetched:", res.data);
            
            if (!res.data || (!res.data.todayFocus && !res.data.reviewQueue)) {
                console.error("❌ Planner: DATA NOT LOADED CORRECTLY", res.data);
                $scope.error = "Data failed to load — check backend context";
                return;
            }

            $scope.tasks = res.data.todayFocus || [];
            $scope.reviewQueue = res.data.reviewQueue || [];
            $scope.masteredToday = res.data.masteredToday || [];
            $scope.stats = res.data.stats || { total: 0, completedToday: 0, pending: 0 };
            
            $scope.loading = false;
        }).catch(function(err) {
            console.error("❌ Planner API Error:", err);
            $scope.error = "Data failed to load — check backend connectivity";
            $scope.loading = false;
        });
    };

    // REAL-TIME INTERACTION (CRITICAL Requirement)
    $scope.toggleComplete = function(task) {
        // Optimistic UI could be added, but per requirement: Update DB -> Re-fetch -> Refresh UI
        const newStatus = task.status === 'Mastered' ? 'In Progress' : 'Mastered';
        
        apiService.updateTopic(task._id, { 
            status: newStatus,
            completedAt: newStatus === 'Mastered' ? new Date() : null,
            lastReviewedAt: new Date()
        }).then(function() {
            // Instant Refresh
            $scope.loadPlanner();
        }).catch(function(err) {
            console.error("Update failed:", err);
            alert("Failed to update status. Please try again.");
        });
    };

    $scope.loadPlanner();
 
    // Listen for global sync events (e.g. from Vault status changes)
    $scope.$on('SYNC_ALL_VIEWS', function() {
        console.log("[PLANNER] Global sync received. Refreshing planner tasks...");
        $scope.loadPlanner();
    });
}]);
