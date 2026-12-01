/*
 * Minimal Google Maps stubs for Playwright. Hooks:
 * window.__map (panTo, clickAt, setZoom, setMapType, getZoom, getCenter,
 * dragStart, mounts), window.__mapStats (mounts, centers),
 * window.__gridLog (grid, selected, hover, styles, points, visibility) and
 * window.__markerLog (count, visible, position, title, svg, kind).
 */
(function () {
  "use strict";

  var stats = (window.__mapStats = { mounts: [], centers: [] });
  var gridLog = (window.__gridLog = {
    grid: null,
    selected: null,
    hover: null,
    style: null,
    selectedStyle: null,
    hoverStyle: null,
    hoverPoint: null,
    clickPoint: null,
    visible: false,
    gridAdds: 0,
    draws: 0,
  });
  var markerLog = (window.__markerLog = {
    count: 0,
    visible: false,
    position: null,
    title: "",
    svg: false,
    kind: "",
  });

  function LatLng(lat, lng) {
    this._lat = lat;
    this._lng = lng;
  }
  LatLng.prototype.lat = function () {
    return this._lat;
  };
  LatLng.prototype.lng = function () {
    return this._lng;
  };

  function scaleFor(zoom) {
    return Math.pow(2, zoom - 20) * 1000000;
  }

  function worldPixels(zoom) {
    return 256 * Math.pow(2, zoom);
  }

  function mercatorY(lat) {
    var sin = Math.sin((lat * Math.PI) / 180);
    return 0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI);
  }

  function latitudeAtY(y) {
    return (Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) * 180) / Math.PI;
  }

  var activeMaps = [];
  var lastMap = null;

  function FakeMap(element, options) {
    options = options || {};
    var self = this;
    var listeners = {};
    var center = new LatLng(options.center.lat, options.center.lng);
    var zoom = options.zoom || 20;
    var mapTypeId = options.mapTypeId || "roadmap";
    var currentOptions = options;
    var idleTimer = null;

    function minimumZoom() {
      return typeof currentOptions.minZoom === "number"
        ? currentOptions.minZoom
        : 0;
    }

    function maximumZoom() {
      return typeof currentOptions.maxZoom === "number"
        ? currentOptions.maxZoom
        : 25;
    }

    function latitudeBounds() {
      var restriction = currentOptions.restriction;
      return restriction && restriction.latLngBounds
        ? restriction.latLngBounds
        : null;
    }

    function constrainCenter(lat, lng, atZoom) {
      var bounds = latitudeBounds();
      if (!bounds) {
        return new LatLng(lat, lng);
      }
      var world = worldPixels(atZoom);
      var half = (element.clientHeight || 0) / (2 * world);
      var north = mercatorY(bounds.north);
      var south = mercatorY(bounds.south);
      var low = north + half;
      var high = south - half;
      var y = mercatorY(lat);
      if (low > high) {
        y = (north + south) / 2;
      } else {
        y = Math.min(high, Math.max(low, y));
      }
      return new LatLng(latitudeAtY(y), lng);
    }

    zoom = Math.min(maximumZoom(), Math.max(minimumZoom(), zoom));
    var initialCenter = constrainCenter(center.lat(), center.lng(), zoom);
    center = new LatLng(initialCenter.lat(), initialCenter.lng());

    stats.mounts.push({
      lat: options.center.lat,
      lng: options.center.lng,
      zoom: options.zoom || 20,
      mapId: options.mapId,
      colorScheme: options.colorScheme || null,
      element: element,
    });

    if (window.__mapsQuota) {
      setTimeout(function () {
        if (window.gm_authFailure) {
          window.gm_authFailure();
        }
      }, 0);
    }

    function fire(event, payload) {
      (listeners[event] || []).forEach(function (handler) {
        handler(payload);
      });
    }

    function scheduleIdle() {
      clearTimeout(idleTimer);
      idleTimer = setTimeout(function () {
        fire("idle");
      }, 120);
    }

    this.addListener = function (event, handler) {
      listeners[event] = listeners[event] || [];
      listeners[event].push(handler);
      return {
        remove: function () {
          listeners[event] = (listeners[event] || []).filter(function (item) {
            return item !== handler;
          });
        },
      };
    };

    this.setCenter = function (next) {
      var constrained = constrainCenter(next.lat, next.lng, zoom);
      center = new LatLng(constrained.lat(), constrained.lng());
      stats.centers.push({
        lat: constrained.lat(),
        lng: constrained.lng(),
      });
      scheduleIdle();
    };
    this.getCenter = function () {
      return center;
    };
    this.setZoom = function (next) {
      var clamped = Math.min(maximumZoom(), Math.max(minimumZoom(), next));
      var constrained = constrainCenter(center.lat(), center.lng(), clamped);
      zoom = clamped;
      center = new LatLng(constrained.lat(), constrained.lng());
      fire("zoom_changed");
      scheduleIdle();
    };
    this.getZoom = function () {
      return zoom;
    };
    this.setMapTypeId = function (type) {
      mapTypeId = type;
      fire("maptypeid_changed");
    };
    this.getMapTypeId = function () {
      return mapTypeId;
    };
    this.setOptions = function (next) {
      currentOptions = Object.assign({}, currentOptions, next);
      var clamped = Math.min(maximumZoom(), Math.max(minimumZoom(), zoom));
      var constrained = constrainCenter(center.lat(), center.lng(), clamped);
      if (clamped !== zoom) {
        zoom = clamped;
        fire("zoom_changed");
        scheduleIdle();
      }
      center = new LatLng(constrained.lat(), constrained.lng());
    };
    this.getOptions = function () {
      return currentOptions;
    };
    this.getBounds = function () {
      var scale = scaleFor(zoom);
      var halfLat = 400 / scale;
      var halfLng = 600 / scale;
      return {
        getSouthWest: function () {
          return new LatLng(center.lat() - halfLat, center.lng() - halfLng);
        },
        getNorthEast: function () {
          return new LatLng(center.lat() + halfLat, center.lng() + halfLng);
        },
      };
    };
    this.getDiv = function () {
      return element;
    };
    this.getProjection = function () {
      return {
        fromLatLngToPoint: function (point) {
          var siny = Math.sin((point.lat() * Math.PI) / 180);
          return {
            x: (point.lng() + 180) / 360,
            y:
              0.5 -
              Math.log((1 + siny) / (1 - siny)) / (4 * Math.PI),
          };
        },
      };
    };

    this.__fireClick = function (lat, lng) {
      gridLog.clickPoint = { lat: lat, lng: lng };
      fire("click", { latLng: new LatLng(lat, lng) });
    };
    this.__dragStart = function () {
      fire("dragstart");
    };
    this.__panTo = function (lat, lng) {
      var constrained = constrainCenter(lat, lng, zoom);
      center = new LatLng(constrained.lat(), constrained.lng());
      scheduleIdle();
    };

    function latLngAtEvent(event) {
      var rect = element.getBoundingClientRect();
      var scale = scaleFor(zoom);
      return new LatLng(
        center.lat() - (event.clientY - rect.top - rect.height / 2) / scale,
        center.lng() + (event.clientX - rect.left - rect.width / 2) / scale,
      );
    }

    element.addEventListener("mousemove", function (event) {
      var point = latLngAtEvent(event);
      gridLog.hoverPoint = { lat: point.lat(), lng: point.lng() };
      fire("mousemove", { latLng: point, domEvent: event });
    });
    element.addEventListener("mouseleave", function (event) {
      gridLog.hoverPoint = null;
      fire("mouseout", { domEvent: event });
    });
    element.addEventListener("click", function (event) {
      var point = latLngAtEvent(event);
      gridLog.clickPoint = { lat: point.lat(), lng: point.lng() };
      fire("click", { latLng: point, domEvent: event });
    });

    activeMaps.push(self);
    lastMap = self;
  }

  function markerPosition(position) {
    if (!position) {
      return null;
    }
    return {
      lat: typeof position.lat === "function" ? position.lat() : position.lat,
      lng: typeof position.lng === "function" ? position.lng() : position.lng,
    };
  }

  function AdvancedMarkerElement(options) {
    options = options || {};
    var self = this;
    var map = null;
    var position = options.position || null;
    var idleHandle = null;
    var element = document.createElement("div");
    element.className = "gmp-advanced-marker";
    element.style.position = "absolute";
    element.style.transform = "translate(-50%, -100%)";
    element.style.zIndex = "10";
    this.element = element;
    this.title = options.title || "";
    if (options.content) {
      element.appendChild(options.content);
    }
    function place() {
      if (!map || !position) {
        return;
      }
      var point = markerPosition(position);
      var center = map.getCenter();
      var scale = scaleFor(map.getZoom());
      var host = map.getDiv();
      element.style.left =
        host.clientWidth / 2 + (point.lng - center.lng()) * scale + "px";
      element.style.top =
        host.clientHeight / 2 - (point.lat - center.lat()) * scale + "px";
    }
    function log() {
      markerLog.kind = "advanced";
      markerLog.visible = map !== null;
      markerLog.position = markerPosition(position);
      markerLog.title = self.title;
      markerLog.svg = element.querySelector("svg") !== null;
    }
    function setMap(next) {
      if (idleHandle) {
        idleHandle.remove();
        idleHandle = null;
      }
      map = next || null;
      if (map) {
        map.getDiv().appendChild(element);
        idleHandle = map.addListener("idle", place);
      } else {
        element.remove();
      }
      place();
      log();
    }
    Object.defineProperty(this, "position", {
      get: function () {
        return position;
      },
      set: function (next) {
        position = next;
        place();
        log();
      },
    });
    Object.defineProperty(this, "map", {
      get: function () {
        return map;
      },
      set: setMap,
    });
    markerLog.count += 1;
    if (options.map) {
      setMap(options.map);
    } else {
      log();
    }
  }

  function Polygon(options) {
    options = options || {};
    var map = options.map || null;
    var paths = options.paths || [];
    var layer = options;

    function logHover() {
      var coordinates = (paths || []).map(function (point) {
        return [point.lng, point.lat];
      });
      gridLog.hover = map
        ? {
            type: "Feature",
            id: "hover-cell",
            geometry: { type: "Polygon", coordinates: [coordinates] },
          }
        : null;
      gridLog.hoverStyle = {
        fillColor: layer.fillColor,
        fillOpacity: layer.fillOpacity,
        strokeColor: layer.strokeColor,
        strokeWeight: layer.strokeWeight,
      };
    }

    this.setMap = function (next) {
      map = next;
      logHover();
    };
    this.getMap = function () {
      return map;
    };
    this.setPaths = function (next) {
      paths = next;
      logHover();
    };
    this.getPath = function () {
      return paths;
    };
    this.getPaths = function () {
      return paths;
    };
    this.setOptions = function (next) {
      layer = Object.assign({}, layer, next);
      logHover();
    };
    logHover();
  }

  function Data(options) {
    options = options || {};
    var map = options.map || null;
    var style = null;
    var features = [];

    function featureFromGeoJson(geojson) {
      var feature = {
        getId: function () {
          return geojson.id;
        },
        getGeometry: function () {
          return geojson.geometry;
        },
        setGeometry: function (geometry) {
          geojson.geometry = geometry;
        },
        getProperty: function (name) {
          return (geojson.properties || {})[name];
        },
        setProperty: function (name, value) {
          geojson.properties = geojson.properties || {};
          geojson.properties[name] = value;
        },
        toGeoJson: function (callback) {
          callback(geojson);
        },
      };
      feature.__geojson = geojson;
      return feature;
    }

    function find(id) {
      return features.filter(function (feature) {
        return feature.getId() === id;
      })[0];
    }

    function log() {
      var grid = find("grid");
      var selected = find("selected-cell");
      gridLog.grid = grid
        ? { type: "Feature", id: "grid", geometry: grid.getGeometry() }
        : null;
      gridLog.selected = selected
        ? {
            type: "Feature",
            id: "selected-cell",
            geometry: selected.getGeometry(),
          }
        : null;
      gridLog.style = style;
      gridLog.selectedStyle = selected ? selected.__override || null : null;
      gridLog.visible = map !== null;
      gridLog.draws += 1;
    }

    this.addGeoJson = function (geojson) {
      var list =
        geojson.type === "FeatureCollection" ? geojson.features : [geojson];
      var added = list.map(function (item) {
        var feature = featureFromGeoJson(item);
        features.push(feature);
        if (item.id === "grid") {
          gridLog.gridAdds += 1;
        }
        return feature;
      });
      log();
      return added;
    };
    this.remove = function (feature) {
      features = features.filter(function (item) {
        return item !== feature;
      });
      log();
    };
    this.forEach = function (callback) {
      features.slice().forEach(callback);
    };
    this.contains = function (feature) {
      return features.indexOf(feature) !== -1;
    };
    this.setStyle = function (next) {
      style = next;
      log();
    };
    this.overrideStyle = function (feature, next) {
      feature.__override = next;
      log();
    };
    this.revertStyle = function (feature) {
      if (feature) {
        feature.__override = null;
      } else {
        features.forEach(function (item) {
          item.__override = null;
        });
      }
      log();
    };
    this.setMap = function (next) {
      map = next;
      log();
    };
    this.getMap = function () {
      return map;
    };
  }

  function Circle(options) {
    options = options || {};
    var map = options.map || null;
    var layer = Object.assign({}, options);

    function log() {
      window.__accuracyLog = map
        ? {
            center: markerPosition(layer.center),
            radius: layer.radius,
            fillColor: layer.fillColor,
            fillOpacity: layer.fillOpacity,
            strokeColor: layer.strokeColor,
          }
        : null;
    }

    this.setMap = function (next) {
      map = next;
      log();
    };
    this.setOptions = function (next) {
      layer = Object.assign({}, layer, next);
      map = layer.map || null;
      log();
    };
    this.getMap = function () {
      return map;
    };
    this.getCenter = function () {
      return layer.center;
    };
    this.getRadius = function () {
      return layer.radius;
    };
    log();
  }

  window.__map = {
    panTo: function (lat, lng) {
      if (lastMap) {
        lastMap.__panTo(lat, lng);
      }
    },
    clickAt: function (lat, lng) {
      if (lastMap) {
        lastMap.__fireClick(lat, lng);
      }
    },
    setZoom: function (zoom) {
      if (lastMap) {
        lastMap.setZoom(zoom);
      }
    },
    setMapType: function (type) {
      if (lastMap) {
        lastMap.setMapTypeId(type);
      }
    },
    getMapTypeId: function () {
      return lastMap ? lastMap.getMapTypeId() : null;
    },
    getOptions: function () {
      return lastMap ? lastMap.getOptions() : null;
    },
    getZoom: function () {
      return lastMap ? lastMap.getZoom() : null;
    },
    getCenter: function () {
      if (!lastMap) {
        return null;
      }
      var center = lastMap.getCenter();
      return { lat: center.lat(), lng: center.lng() };
    },
    dragStart: function () {
      if (lastMap) {
        lastMap.__dragStart();
      }
    },
    mounts: function () {
      return stats.mounts;
    },
  };

  window.google = {
    maps: {
      importLibrary: function (library) {
        if (library === "marker") {
          return Promise.resolve({
            AdvancedMarkerElement: AdvancedMarkerElement,
          });
        }
        return Promise.resolve({});
      },
      Map: FakeMap,
      LatLng: LatLng,
      Circle: Circle,
      Data: Data,
      Polygon: Polygon,
      marker: {
        AdvancedMarkerElement: AdvancedMarkerElement,
      },
      ControlPosition: {
        LEFT_TOP: "left-top",
        RIGHT_TOP: "right-top",
      },
    },
  };
})();
