app.controller('libraryController', ['$scope', 'apiService', '$sce', '$timeout', '$window', function($scope, apiService, $sce, $timeout, $window) {
    $scope.loading = true;
    $scope.assets = [];
    $scope.activeFilter = 'All';
    $scope.searchQuery = '';
    $scope.error = null;

    $scope.loadLibrary = function() {
        $scope.loading = true;
        $scope.error = null;
        apiService.getLibraryAssets().then(function(res) {
            // STRICT DEBUG LOG
            console.log("✅ Library Data Fetched:", res.data);

            if (!res.data || !Array.isArray(res.data)) {
                console.error("❌ Library: DATA NOT LOADED", res.data);
                $scope.error = "Data failed to load — check backend context";
                return;
            }

            $scope.assets = res.data;
            
            $scope.loading = false;
        }).catch(function(err) {
            console.error("❌ Library API Error:", err);
            $scope.error = "Data failed to load — check backend connectivity";
            $scope.loading = false;
        });
    };

    // STRICT FILTER LOGIC (MANDATORY Requirement)
    $scope.setFilter = function(type) {
        $scope.activeFilter = type;
    };

    $scope.filteredAssets = function(asset) {
        if ($scope.activeFilter === 'All') return true;
        
        // Match Filter Pills
        const typeMap = {
            'PDFs': 'PDF',
            'Links': 'Link',
            'Notes': 'Note'
        };
        
        return asset.type === typeMap[$scope.activeFilter];
    };

    $scope.getIcon = function(type) {
        switch(type) {
            case 'PDF': return 'fa-file-pdf';
            case 'Link': return 'fa-link';
            case 'Note': return 'fa-note-sticky';
            default: return 'fa-file';
        }
    };

    $scope.getTypeClass = function(type) {
        switch(type) {
            case 'PDF': return 'text-danger';
            case 'Link': return 'text-info';
            case 'Note': return 'text-warning';
            default: return 'text-muted';
        }
    };
    
    // ════════ PREVIEW SYSTEM ════════
    $scope.previewAssetData = null;
    $scope.previewType = 'error';
    $scope.previewUrl = '';

    function resolveResourceUrl(url) {
        if (!url) return '';
        var cleanUrl = url.replace(/\\/g, '/');
        
        // Handle legacy absolute disk paths (e.g., E:/Study_Tracker/public/uploads/...)
        var uploadsIndex = cleanUrl.indexOf('/uploads/');
        if (uploadsIndex !== -1) {
            cleanUrl = cleanUrl.substring(uploadsIndex); // Extracts /uploads/...
        } else if (cleanUrl.startsWith('public/')) {
            cleanUrl = cleanUrl.substring(6); // Leaves /...
        }

        if (cleanUrl.startsWith('http')) return cleanUrl;
        if (cleanUrl.startsWith('/')) return cleanUrl;
        return '/' + cleanUrl;
    }

    function convertToEmbedUrl(url) {
        if (!url) return '';
        
        // Already an embed URL?
        if (url.includes('youtube.com/embed/') || url.includes('youtube-nocookie.com/embed/') || url.includes('player.vimeo.com/video/')) {
            return url;
        }

        // YouTube (Standard, Short, Shorts, Mobile)
        var ytMatch = url.match(/(?:https?:\/\/)?(?:www\.)?(?:youtube\.com|youtu\.be|youtube-nocookie\.com)\/(?:watch\?v=|embed\/|shorts\/)?([^&?\/]+)/);
        if (ytMatch && ytMatch[1]) {
            return 'https://www.youtube-nocookie.com/embed/' + ytMatch[1];
        }

        // Vimeo
        var vimeoMatch = url.match(/(?:https?:\/\/)?(?:www\.)?vimeo\.com\/(?:video\/)?([^&?\/]+)/);
        if (vimeoMatch && vimeoMatch[1]) {
            return 'https://player.vimeo.com/video/' + vimeoMatch[1];
        }

        return url;
    }

    $scope.previewAsset = function(asset) {
        $scope.previewAssetData = asset;
        var rawUrl = asset.link || asset.url || asset.fileUrl;
        var resolvedUrl = resolveResourceUrl(rawUrl);
        $scope.resolvedUrl = resolvedUrl;

        if (!resolvedUrl) return;

        var type = asset.type || asset.assetType;

        switch(type) {
            case 'Link':
                window.open(resolvedUrl, '_blank', 'noopener,noreferrer');
                break;

            case 'PDF':
                $scope.previewType = 'pdf';
                
                // Handle local File objects (e.g., from a fresh upload)
                var pdfUrl = resolvedUrl;
                if (asset.file instanceof File) {
                    pdfUrl = URL.createObjectURL(asset.file);
                }

                console.log('Attempting to load PDF URL:', pdfUrl);
                $scope.previewUrl = $sce.trustAsResourceUrl(pdfUrl);
                $scope.resolvedUrl = pdfUrl; // Update resolvedUrl for fallback download link
                openPreviewModal();
                break;

            case 'Video':
                var isEmbed = resolvedUrl.includes('youtube.com') || resolvedUrl.includes('youtu.be') || resolvedUrl.includes('vimeo.com');
                if (isEmbed) {
                    $scope.previewType = 'video-embed';
                    $scope.previewUrl = $sce.trustAsResourceUrl(convertToEmbedUrl(resolvedUrl));
                } else {
                    $scope.previewType = 'video-native';
                    $scope.previewUrl = $sce.trustAsResourceUrl(resolvedUrl);
                }
                openPreviewModal();
                break;

            case 'PPT':
            case 'Spreadsheet':
                window.open(resolvedUrl, '_blank');
                break;

            default:
                window.open(resolvedUrl, '_blank');
                break;
        }
    };

    function openPreviewModal() {
        $timeout(function() {
            var modalEl = document.getElementById('vaultPreviewModal');
            if (modalEl) {
                var modal = bootstrap.Modal.getInstance(modalEl) || new bootstrap.Modal(modalEl);
                modal.show();
            }
        });
    }

    $scope.loadLibrary();
}]);
