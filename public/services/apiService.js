app.service('apiService', ['$http', '$window', function($http, $window) {
    
    // Helper to get current userId for explicit query param identification
    const getUserId = () => {
        const userStr = $window.localStorage.getItem('user');
        if (!userStr) return null;
        try {
            const user = JSON.parse(userStr);
            return user.id || user._id;
        } catch(e) { return null; }
    };

    const getParams = (extra = {}) => {
        return { params: { ...extra, userId: getUserId() } };
    };

    // Tracks
    this.getTracks = () => $http.get('/api/tracks', getParams());
    this.createTrack = (data) => $http.post('/api/tracks', data, getParams());
    this.updateTrack = (id, data) => $http.put('/api/tracks/' + id, data, getParams());
    this.deleteTrack = (id) => $http.delete('/api/tracks/' + id, getParams());

    this.getDashboardStats = (trackId) => {
        return $http.get('/api/analytics/dashboard', getParams({ track: trackId }));
    };
    this.getAnalyticsSummary = () => $http.get('/api/analytics/summary', getParams());
    this.migrateUser = () => $http.post('/api/analytics/migrate', {}, getParams());

    // Planner
    this.getPlannerTasks = () => $http.get('/api/planner/daily', getParams());

    // Library
    this.getLibraryAssets = () => $http.get('/api/library/assets', getParams());

    // Courses
    this.getCourses = (trackId) => {
        return $http.get('/api/courses', getParams({ track: trackId }));
    };
    this.getCourseDetail = (id) => $http.get('/api/courses/' + id, getParams());
    this.createCourse = (data) => $http.post('/api/courses', data, getParams());
    this.updateCourse = (id, data) => $http.put('/api/courses/' + id, data, getParams());
    this.deleteCourse = (id) => $http.delete('/api/courses/' + id, getParams());

    // Topics
    this.getTopics = (courseId) => {
        return $http.get('/api/topics', getParams({ course: courseId }));
    };
    this.createTopic = (data) => $http.post('/api/topics', data, getParams());
    this.updateTopic = (id, data) => $http.put('/api/topics/' + id, data, getParams());
    this.deleteTopic = (id) => $http.delete('/api/topics/' + id, getParams());
    this.getTopicAssets = (id) => $http.get('/api/topics/' + id + '/assets', getParams());

    // Assets (Unified into Topics)
    this.createAsset = (assetData) => {
        const params = getParams();
        if (assetData.file) {
            var fd = new FormData();
            for (var key in assetData) {
                if(assetData[key] !== undefined) fd.append(key, assetData[key]);
            }
            return $http.post('/api/topics', fd, {
                params: params.params,
                transformRequest: angular.identity,
                headers: {'Content-Type': undefined}
            });
        }
        return $http.post('/api/topics', assetData, params);
    };
    this.deleteAsset = (id) => $http.delete('/api/topics/' + id, getParams());

    // Profiles & Account
    this.getUserInfo = () => $http.get('/api/auth/me', getParams());
    this.updateProfile = (data) => $http.put('/api/auth/profile', data, getParams());
    this.updatePreferences = (data) => $http.put('/api/auth/preferences', data, getParams());
    this.deleteAccount = () => $http.delete('/api/auth/account', getParams());
}]);
