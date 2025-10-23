/**
 * Offline OrbitControls.js for STABILIZER 3D Earth
 * Author: Adapted for offline use
 * Usage: <script src="OrbitControls.js"></script>
 */

(function () {
  if (typeof THREE === 'undefined') {
    console.error('THREE.js must be loaded before OrbitControls.js');
    return;
  }

  THREE.OrbitControls = function (object, domElement) {
    this.object = object;
    this.domElement = domElement || document;

    // API
    this.enabled = true;
    this.enableDamping = false;
    this.dampingFactor = 0.05;
    this.enableZoom = true;
    this.zoomSpeed = 1.0;
    this.enableRotate = true;
    this.rotateSpeed = 1.0;
    this.enablePan = true;
    this.panSpeed = 1.0;

    // internals
    let scope = this;
    let state = { NONE: -1, ROTATE: 0, ZOOM: 1, PAN: 2 };
    let currentState = state.NONE;
    let EPS = 0.000001;

    let rotateStart = new THREE.Vector2();
    let rotateEnd = new THREE.Vector2();
    let rotateDelta = new THREE.Vector2();

    let panStart = new THREE.Vector2();
    let panEnd = new THREE.Vector2();
    let panDelta = new THREE.Vector2();

    let phi = 0, theta = 0;
    let radius = 1;

    // EVENTS
    function getMouseOnScreen(pageX, pageY) {
      return new THREE.Vector2(
        (pageX - domElement.offsetLeft) / domElement.clientWidth,
        (pageY - domElement.offsetTop) / domElement.clientHeight
      );
    }

    function onMouseDown(event) {
      if (!scope.enabled) return;
      event.preventDefault();

      if (event.button === 0 && scope.enableRotate) {
        currentState = state.ROTATE;
        rotateStart.copy(getMouseOnScreen(event.pageX, event.pageY));
      } else if (event.button === 1 && scope.enableZoom) {
        currentState = state.ZOOM;
      } else if (event.button === 2 && scope.enablePan) {
        currentState = state.PAN;
        panStart.copy(getMouseOnScreen(event.pageX, event.pageY));
      }

      document.addEventListener('mousemove', onMouseMove, false);
      document.addEventListener('mouseup', onMouseUp, false);
    }

    function onMouseMove(event) {
      if (!scope.enabled) return;

      if (currentState === state.ROTATE) {
        rotateEnd.copy(getMouseOnScreen(event.pageX, event.pageY));
        rotateDelta.subVectors(rotateEnd, rotateStart);

        theta -= 2 * Math.PI * rotateDelta.x * scope.rotateSpeed;
        phi -= 2 * Math.PI * rotateDelta.y * scope.rotateSpeed;

        rotateStart.copy(rotateEnd);
      } else if (currentState === state.PAN) {
        panEnd.copy(getMouseOnScreen(event.pageX, event.pageY));
        panDelta.subVectors(panEnd, panStart);

        scope.pan(panDelta.x, panDelta.y);

        panStart.copy(panEnd);
      }
    }

    function onMouseUp() {
      currentState = state.NONE;
      document.removeEventListener('mousemove', onMouseMove, false);
      document.removeEventListener('mouseup', onMouseUp, false);
    }

    function onMouseWheel(event) {
      if (!scope.enabled || !scope.enableZoom) return;
      event.preventDefault();

      let delta = 0;
      if (event.wheelDelta !== undefined) {
        delta = event.wheelDelta;
      } else if (event.deltaY !== undefined) {
        delta = -event.deltaY;
      }

      scope.dolly(delta * 0.001 * scope.zoomSpeed);
    }

    this.pan = function (deltaX, deltaY) {
      let offset = new THREE.Vector3();
      offset.copy(scope.object.position).sub(new THREE.Vector3(0,0,0));
      let targetDistance = offset.length();

      targetDistance *= Math.tan((scope.object.fov || 45 / 2) * Math.PI / 180.0);

      let panX = 2 * deltaX * targetDistance / domElement.clientHeight;
      let panY = 2 * deltaY * targetDistance / domElement.clientHeight;

      let pan = new THREE.Vector3();
      pan.set(-panX, panY, 0);
      scope.object.position.add(pan);
    };

    this.dolly = function (delta) {
      let offset = new THREE.Vector3();
      offset.copy(scope.object.position);
      let scale = 1 + delta * 0.1;
      offset.multiplyScalar(scale);
      scope.object.position.copy(offset);
    };

    this.update = function () {
      let offset = new THREE.Vector3();
      offset.copy(scope.object.position);

      theta = theta || 0;
      phi = phi || 0;
      radius = offset.length();

      offset.x = radius * Math.sin(phi) * Math.sin(theta);
      offset.y = radius * Math.cos(phi);
      offset.z = radius * Math.sin(phi) * Math.cos(theta);

      scope.object.position.copy(offset);

      if (scope.enableDamping) {
        theta *= 1 - scope.dampingFactor;
        phi *= 1 - scope.dampingFactor;
      }

      scope.object.lookAt(new THREE.Vector3(0, 0, 0));
    };

    domElement.addEventListener('mousedown', onMouseDown, false);
    domElement.addEventListener('wheel', onMouseWheel, false);
  };
})();
