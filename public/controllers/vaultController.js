app.controller('vaultController', ['$scope', 'apiService', '$routeParams', '$sce', '$timeout', '$location', '$rootScope', function($scope, apiService, $routeParams, $sce, $timeout, $location, $rootScope) {
    $scope.course = null;
    $scope.topicTree = [];
    $scope.flatTopics = [];
    $scope.parentMap = {}; // ID -> Title mapping
    $scope.loading = true;
    $scope.settingsOpen = false;

    // Scratchpad
    $scope.scratchpadContent = '';
    var scratchpadTimer = null;

    // New topic/sub-topic forms
    $scope.forms = {
        newTopicTitle: '',
        newSubTopicTitle: ''
    };
    $scope.activeParentId = null;

    // Asset modal
    $scope.activeTopicId = null;
    $scope.newAsset = {};

    // Preview
    $scope.previewAssetData = null;
    $scope.previewType = 'error';
    $scope.previewUrl = '';

    $scope.expandedNodes = [];
    $scope.activeNoteIndex = -1;
    var noteTimer = null;

    // ════════ HELPERS ════════
    function buildParentMap() {
        var map = {};
        var breadcrumbs = {};
        var idToTopic = {};
        
        $scope.flatTopics.forEach(function(t) { idToTopic[t._id] = t; });
        
        $scope.flatTopics.forEach(function(t) {
            // 1. Simple ID -> Title (for legacy/other lookups)
            map[t._id] = t.title;

            // 2. Build full breadcrumb (Path to parent)
            var path = [];
            var curr = t;
            var parentId = curr.parentTopicId;
            
            // Limit depth to 10 to prevent cycles
            var depth = 0;
            while (parentId && idToTopic[parentId] && depth < 10) {
                var parent = idToTopic[parentId];
                path.unshift(parent.title);
                parentId = parent.parentTopicId;
                depth++;
            }
            
            breadcrumbs[t._id] = path.join(' > ');
        });

        $scope.parentMap = map;
        $scope.breadcrumbMap = breadcrumbs;
        console.log("[VAULT] Metadata maps built for " + $scope.flatTopics.length + " topics");
    }

    function stableSort(topics) {
        return topics.sort(function(a, b) {
            // Priority 1: order field
            if (a.order !== b.order) return a.order - b.order;
            // Priority 2: title
            return a.title.localeCompare(b.title);
        });
    }

    // ════════ INIT ════════
    $scope.loadVault = function() {
        $scope.loading = true;
        apiService.getCourseDetail($routeParams.courseId).then(function(res) {
            $scope.course = res.data.course;
            $scope.course.notes = $scope.course.notes || [];
            if ($scope.course.notes.length > 0) $scope.activeNoteIndex = 0;
            $scope.flatTopics = res.data.topics;
            $scope.topicTree = res.data.tree;
            buildParentMap();
            $scope.loading = false;
        }).catch(function() {
            $location.path('/dashboard');
        });
    };

    function restoreExpandedState(nodes) {
        if (!nodes) return;
        nodes.forEach(function(node) {
            if ($scope.expandedNodes.indexOf(node._id) !== -1) node.expanded = true;
            else if ($scope.course.vaultSettings && $scope.course.vaultSettings.defaultExpanded === 'expand') node.expanded = true;
            restoreExpandedState(node.children);
        });
    }

    $scope.refreshDataSilently = function() {
        apiService.getCourseDetail($routeParams.courseId).then(function(res) {
            $scope.course.progress = res.data.course.progress;
            $scope.flatTopics = res.data.topics;
            buildParentMap();
            var newTree = res.data.tree;
            restoreExpandedState(newTree);
            $scope.topicTree = newTree;
            
            // Sync all views (Planner, Sidebar)
            $timeout(function() {
                $rootScope.$broadcast('SYNC_ALL_VIEWS');
            }, 100);
        });
    };

    // ════════ TOPIC TREE ════════
    $scope.toggleExpand = function(topic) {
        topic.expanded = !topic.expanded;
        if (topic.expanded) {
            if ($scope.expandedNodes.indexOf(topic._id) === -1) $scope.expandedNodes.push(topic._id);
        } else {
            var idx = $scope.expandedNodes.indexOf(topic._id);
            if (idx !== -1) $scope.expandedNodes.splice(idx, 1);
        }
    };

    $scope.addRootTopic = function() {
        if (!$scope.forms.newTopicTitle) return;
        apiService.createTopic({ course: $scope.course._id, title: $scope.forms.newTopicTitle, parentTopicId: null })
        .then(function() {
            $scope.forms.newTopicTitle = '';
            $scope.refreshDataSilently();
        });
    };

    $scope.showSubTopicForm = function(parentId) {
        $scope.activeParentId = ($scope.activeParentId === parentId) ? null : parentId;
        $scope.forms.newSubTopicTitle = '';
    };

    $scope.closeSubTopicForm = function() {
        $scope.activeParentId = null;
    };

    $scope.addSubTopic = function(parentId) {
        if (!$scope.forms.newSubTopicTitle) return;
        apiService.createTopic({ course: $scope.course._id, title: $scope.forms.newSubTopicTitle, parentTopicId: parentId })
        .then(function() {
            $scope.forms.newSubTopicTitle = '';
            $scope.activeParentId = null;
            if ($scope.expandedNodes.indexOf(parentId) === -1) $scope.expandedNodes.push(parentId);
            $scope.refreshDataSilently();
        });
    };

    $scope.updateTopicStatus = function(topic) {
        apiService.updateTopic(topic._id, { status: topic.status }).then(function() {
            $scope.refreshDataSilently();
        }).catch(function(err) {
            if (err.status === 403) {
                alert("Cannot manually update status of a parent chapter. Completion is derived from its sub-topics.");
                $scope.refreshDataSilently(); // Reset state
            }
        });
    };

    $scope.deleteTopic = function(topicId) {
        if (confirm('Are you sure you want to delete this topic and all its assets?')) {
            apiService.deleteTopic(topicId).then(function() {
                $scope.flatTopics = $scope.flatTopics.filter(function(t) { return t._id !== topicId; });
                
                // Helper to remove from tree recursively
                function removeFromTree(nodes) {
                    for (var i = 0; i < nodes.length; i++) {
                        if (nodes[i]._id === topicId) {
                            nodes.splice(i, 1);
                            return true;
                        }
                        if (nodes[i].children && nodes[i].children.length > 0) {
                            if (removeFromTree(nodes[i].children)) return true;
                        }
                    }
                    return false;
                }
                removeFromTree($scope.topicTree);
            });
        }
    };

    // Topic Edit Modal
    $scope.editTopicData = null;
    $scope.openEditTopicModal = function(topic) {
        $scope.editTopicData = angular.copy(topic);
        var modalEl = document.getElementById('vaultEditTopicModal');
        var modal = bootstrap.Modal.getInstance(modalEl) || new bootstrap.Modal(modalEl);
        modal.show();
    };

    $scope.saveTopicEdit = function() {
        if (!$scope.editTopicData.title) return;
        apiService.updateTopic($scope.editTopicData._id, { title: $scope.editTopicData.title }).then(function() {
            var modal = bootstrap.Modal.getInstance(document.getElementById('vaultEditTopicModal'));
            modal.hide();
            
            var found = $scope.flatTopics.find(function(t) { return t._id === $scope.editTopicData._id; });
            if (found) found.title = $scope.editTopicData.title;
        });
    };

    // ════════ KANBAN ════════
    $scope.getTopicsByStatus = function(status) {
        // Show ONLY leaf nodes (actionable tasks)
        var filtered = $scope.flatTopics.filter(function(t) { 
            return t.status === status && t.isLeaf; 
        });
        return stableSort(filtered);
    };

    $scope.moveTopicKanban = function(topic, newStatus) {
        var oldStatus = topic.status;
        
        // Optimistic UI for the child card
        topic.status = newStatus;
 
        apiService.updateTopic(topic._id, { status: newStatus }).then(function() {
            // Full sync to update parents and other views
            $scope.refreshDataSilently();
        }).catch(function(err) {
            console.error("[KANBAN] Move failed, rolling back", err);
            topic.status = oldStatus;
        });
    };

    $scope.handleKanbanDrop = function(topicId, newStatus) {
        var topic = $scope.flatTopics.find(function(t) { return t._id === topicId; });
        if (topic && topic.status !== newStatus) {
            $scope.moveTopicKanban(topic, newStatus);
        }
    };

    // ════════ MULTI-NOTEBOOK ════════
    $scope.selectNote = function(idx) {
        $scope.activeNoteIndex = idx;
    };

    $scope.focusNoteTitle = function() {
        $timeout(function() {
            var input = document.getElementById('noteTitleInput');
            if (input) input.focus();
        }, 0);
    };

    $scope.addNote = function() {
        $scope.course.notes = $scope.course.notes || [];
        $scope.course.notes.push({ title: 'Untitled Note', content: '', updatedAt: new Date() });
        $scope.activeNoteIndex = $scope.course.notes.length - 1;
        $scope.saveNotes();
    };

    $scope.deleteNote = function(idx) {
        if (confirm('Delete this note?')) {
            $scope.course.notes.splice(idx, 1);
            if ($scope.activeNoteIndex >= $scope.course.notes.length) $scope.activeNoteIndex = $scope.course.notes.length - 1;
            $scope.saveNotes();
        }
    };

    $scope.triggerNoteSave = function() {
        if ($scope.course.notes[$scope.activeNoteIndex]) {
            $scope.course.notes[$scope.activeNoteIndex].updatedAt = new Date();
        }
        if (noteTimer) $timeout.cancel(noteTimer);
        noteTimer = $timeout(function() {
            $scope.saveNotes();
        }, 800);
    };

    $scope.saveNotes = function() {
        apiService.updateCourse($scope.course._id, { notes: $scope.course.notes });
    };

    // ════════ VAULT SETTINGS ════════
    $scope.toggleSettings = function() {
        $scope.settingsOpen = !$scope.settingsOpen;
    };

    $scope.saveVaultSettings = function() {
        apiService.updateCourse($scope.course._id, {
            vaultSettings: $scope.course.vaultSettings
        }).then(function(res) {
            $scope.course = res.data;
            $scope.settingsOpen = false;
        });
    };

    // ════════ ASSETS ════════
    $scope.openAssetModal = function(topicId) {
        $scope.activeTopicId = topicId;
        $scope.newAsset = { topic: topicId, assetType: 'Link', inputType: 'link' };
        var modalEl = document.getElementById('vaultAssetModal');
        var modal = bootstrap.Modal.getInstance(modalEl) || new bootstrap.Modal(modalEl);
        modal.show();
    };

    $scope.createAsset = function() {
        if (!$scope.newAsset.title) return;

        // Common metadata
        var assetData = {
            course: $scope.course._id,
            topic: $scope.activeTopicId, // Used by createAsset
            parentTopicId: $scope.activeTopicId, // Used by createTopic fallback
            title: $scope.newAsset.title,
            assetType: $scope.newAsset.assetType,
            status: 'To-Do'
        };

        if ($scope.newAsset.inputType === 'file' && $scope.newAsset.file) {
            assetData.file = $scope.newAsset.file;
            apiService.createAsset(assetData).then(function() {
                finishAssetCreation();
            });
        } else {
            assetData.url = $scope.newAsset.url;
            apiService.createTopic(assetData).then(function() {
                finishAssetCreation();
            });
        }
    };

    function finishAssetCreation() {
        var modal = bootstrap.Modal.getInstance(document.getElementById('vaultAssetModal'));
        if (modal) modal.hide();
        if ($scope.expandedNodes.indexOf($scope.activeTopicId) === -1) $scope.expandedNodes.push($scope.activeTopicId);
        $scope.refreshDataSilently();
    }

    $scope.deleteAsset = function(assetId) {
        if (confirm('Delete this asset?')) {
            apiService.deleteAsset(assetId).then(function() {
                $scope.refreshDataSilently();
            });
        }
    };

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
        var rawUrl = asset.previewUrl || asset.fileUrl || asset.url || asset.link;
        var resolvedUrl = resolveResourceUrl(rawUrl);
        $scope.resolvedUrl = resolvedUrl;

        if (!resolvedUrl) return;

        // ════════ DYNAMIC ROUTING ════════
        var type = asset.assetType || asset.type;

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
                // FALLBACK for Localhost: Google Viewer won't work on localhost
                // For Production: Use https://docs.google.com/viewer?url={url}&embedded=true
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

    // ════════ HELPERS ════════
    $scope.getAssetIcon = function(type) {
        var icons = {
            'PDF': 'fa-file-pdf icon-PDF',
            'PPT': 'fa-file-powerpoint icon-PPT',
            'Video': 'fa-video icon-Video',
            'Link': 'fa-link icon-Link',
            'Markdown': 'fa-file-lines icon-Markdown',
            'Spreadsheet': 'fa-file-excel text-success',
            'File': 'fa-file icon-File'
        };
        return icons[type] || 'fa-file icon-File';
    };

    $scope.getStatusBadgeClass = function(status) {
        if (status === 'To-Do') return 'badge-todo';
        if (status === 'In Progress') return 'badge-inprogress';
        if (status === 'Mastered') return 'badge-mastered';
        return '';
    };

    $scope.loadVault();
}]);

// Drag and drop directives for Kanban
app.directive('draggableCard', function() {
    return function(scope, element) {
        var el = element[0];
        el.draggable = true;
        el.style.cursor = 'grab';
        el.addEventListener('dragstart', function(e) {
            e.dataTransfer.effectAllowed = 'move';
            e.dataTransfer.setData('text/plain', scope.t._id);
            this.style.opacity = '0.5';
        });
        el.addEventListener('dragend', function() {
            this.style.opacity = '1';
        });
    };
});

app.directive('droppableCol', function() {
    return {
        scope: { onDrop: '&', dropStatus: '@' },
        link: function(scope, element) {
            var el = element[0];
            el.addEventListener('dragover', function(e) {
                e.preventDefault();
                e.dataTransfer.dropEffect = 'move';
                this.style.backgroundColor = 'rgba(255,255,255,0.05)';
            });
            el.addEventListener('dragleave', function() {
                this.style.backgroundColor = 'transparent';
            });
            el.addEventListener('drop', function(e) {
                e.preventDefault();
                this.style.backgroundColor = 'transparent';
                var topicId = e.dataTransfer.getData('text/plain');
                if (topicId) {
                    scope.$apply(function() {
                        scope.onDrop({topicId: topicId, status: scope.dropStatus});
                    });
                }
            });
        }
    };
});

// File upload directive (reused)
app.directive('fileModel', ['$parse', function ($parse) {
    return {
        restrict: 'A',
        link: function(scope, element, attrs) {
            var model = $parse(attrs.fileModel);
            var modelSetter = model.assign;
            element.bind('change', function(){
                scope.$apply(function(){ modelSetter(scope, element[0].files[0]); });
            });
        }
    };
}]);
