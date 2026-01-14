<template>
  <div class="building-scene-container">
    <div ref="sceneRef" class="scene"></div>
    <div class="scene-info">
      <div class="scene-title">3D楼层可视化</div>
      <div class="scene-stats">当前楼层: {{ currentFloor }}楼 | 老人数量: {{ currentFloorResidents.length }}</div>
    </div>
    <div class="scene-controls">
      <el-button size="small" @click="toggleFloor">
        <el-icon><SwitchButton /></el-icon>
        {{ currentFloor === 1 ? '切换到2楼' : currentFloor === 2 ? '切换到3楼' : '切换到1楼' }}
      </el-button>
      <el-button size="small" @click="resetCamera">
        <el-icon><RefreshRight /></el-icon>
        重置视角
      </el-button>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, computed, watch } from 'vue';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls';
import { SwitchButton, RefreshRight } from '@element-plus/icons-vue';

// 定义组件属性
const props = defineProps({
  residents: {
    type: Array,
    default: () => []
  }
});

// 响应式数据
const sceneRef = ref(null);
const currentFloor = ref(1); // 默认显示1楼

// 计算当前楼层的老人数量
const currentFloorResidents = computed(() => {
  return props.residents.filter(resident => {
    if (!resident || !resident.room_number || resident.status !== '入住') return false;
    const roomNumber = String(resident.room_number);
    // 确保能正确提取楼层号
    const floor = parseInt(roomNumber[0]) || 1;
    return floor === currentFloor.value;
  });
});

// Three.js相关变量
let scene, camera, renderer, controls;
let floorObjects = [];
let residentMarkers = [];
let animationId = null;
// 交互相关变量
let raycaster = new THREE.Raycaster();
let mouse = new THREE.Vector2();
let hoveredRoom = null;
let rooms = []; // 存储所有房间对象

// 房间位置映射 - 确保与房间创建时的位置一致
const roomPositionMap = {
  '01': { x: -3.5, z: -3.5 },
  '02': { x: 3.5, z: -3.5 },
  '03': { x: -3.5, z: 3.5 },
  '04': { x: 3.5, z: 3.5 }
};

// 初始化Three.js场景
const initScene = () => {
  if (!sceneRef.value) {
    console.error('场景容器不存在');
    return;
  }

  // 创建场景
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0xf5f7fa);

  // 创建相机
  camera = new THREE.PerspectiveCamera(
    60,
    sceneRef.value.clientWidth / sceneRef.value.clientHeight,
    0.1,
    500
  );
  camera.position.set(15, 15, 15);
  camera.lookAt(0, 0, 0);

  // 创建渲染器
  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(sceneRef.value.clientWidth, sceneRef.value.clientHeight);
  renderer.setPixelRatio(window.devicePixelRatio);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  sceneRef.value.appendChild(renderer.domElement);

  // 添加轨道控制器
  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.05;
  controls.minDistance = 10;
  controls.maxDistance = 40;
  controls.maxPolarAngle = Math.PI / 2 - 0.1;
  controls.target.set(0, 0, 0);
  controls.update();

  // 添加灯光
  // 环境光 - 降低强度，让其他光源更明显
  const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
  scene.add(ambientLight);

  // 主光源 - 模拟太阳光
  const directionalLight = new THREE.DirectionalLight(0xffffff, 1.0);
  directionalLight.position.set(15, 30, 10);
  directionalLight.castShadow = true;
  directionalLight.shadow.camera.left = -25;
  directionalLight.shadow.camera.right = 25;
  directionalLight.shadow.camera.top = 25;
  directionalLight.shadow.camera.bottom = -25;
  directionalLight.shadow.camera.near = 0.5;
  directionalLight.shadow.camera.far = 100;
  directionalLight.shadow.mapSize.width = 4096;
  directionalLight.shadow.mapSize.height = 4096;
  directionalLight.shadow.bias = -0.0001;
  scene.add(directionalLight);

  // 补光灯 - 模拟天空光
  const fillLight = new THREE.DirectionalLight(0x87ceeb, 0.5);
  fillLight.position.set(-15, 20, -10);
  scene.add(fillLight);

  // 暖色调环境光 - 增加温馨感
  const warmAmbientLight = new THREE.AmbientLight(0xffa500, 0.2);
  scene.add(warmAmbientLight);

  // 房间内点光源 - 为每个楼层添加
  const pointLight1 = new THREE.PointLight(0xffffff, 0.8, 20);
  pointLight1.position.set(0, 2, 0);
  scene.add(pointLight1);

  const pointLight2 = new THREE.PointLight(0xffffff, 0.8, 20);
  pointLight2.position.set(0, 5, 0);
  scene.add(pointLight2);

  const pointLight3 = new THREE.PointLight(0xffffff, 0.8, 20);
  pointLight3.position.set(0, 8, 0);
  scene.add(pointLight3);

  // 聚光灯 - 增强重点区域照明
  const spotLight1 = new THREE.SpotLight(0xffffff, 1.5, 30, Math.PI / 4, 0.1, 2);
  spotLight1.position.set(10, 15, 10);
  spotLight1.target.position.set(0, 0, 0);
  spotLight1.castShadow = true;
  spotLight1.shadow.mapSize.width = 2048;
  spotLight1.shadow.mapSize.height = 2048;
  scene.add(spotLight1);
  scene.add(spotLight1.target);

  const spotLight2 = new THREE.SpotLight(0xffffff, 1.5, 30, Math.PI / 4, 0.1, 2);
  spotLight2.position.set(-10, 15, -10);
  spotLight2.target.position.set(0, 0, 0);
  spotLight2.castShadow = true;
  spotLight2.shadow.mapSize.width = 2048;
  spotLight2.shadow.mapSize.height = 2048;
  scene.add(spotLight2);
  scene.add(spotLight2.target);

  // 删除网格辅助线
  // const gridHelper = new THREE.GridHelper(20, 20, 0xe0e0e0, 0xf0f0f0);
  // scene.add(gridHelper);

  // 创建楼层
  createFloors();

  // 创建老人标记
  updateResidentMarkers();

  // 开始动画循环
  animate();

  // 监听窗口大小变化
  window.addEventListener('resize', onWindowResize);
  
  // 添加鼠标事件监听器
  if (renderer) {
    renderer.domElement.addEventListener('mousemove', onMouseMove);
    renderer.domElement.addEventListener('click', onMouseClick);
  }
  
  console.log('3D场景初始化完成');
};

// 鼠标移动事件
const onMouseMove = (event) => {
  // 计算鼠标在标准化设备坐标中的位置
  const rect = renderer.domElement.getBoundingClientRect();
  mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
};

// 鼠标点击事件
const onMouseClick = (event) => {
  // 实现点击逻辑，如果需要的话
};

// 重置房间高亮状态
const resetRoomHighlight = () => {
  rooms.forEach(room => {
    if (room.children.length > 0) {
      // 重置所有墙壁材质
      room.children.forEach(child => {
        if (child.material && child.userData.originalColor) {
          child.material.color.set(child.userData.originalColor);
        }
      });
    }
  });
};

// 高亮房间
const highlightRoom = (room) => {
  resetRoomHighlight();
  
  if (room) {
    room.children.forEach(child => {
      if (child.material && child.geometry && child.material.color) {
        // 存储原始颜色
        if (!child.userData.originalColor) {
          child.userData.originalColor = child.material.color.getHex();
        }
        
        // 高亮墙壁
        if (child.geometry.type === 'BoxGeometry' && Math.abs(child.scale.y - 2.5) < 0.1) {
          child.material.color.set(0x409eff);
        }
      }
    });
  }
};

// 创建楼层
const createFloors = () => {
  // 清除现有楼层
  floorObjects.forEach(floor => {
    scene.remove(floor);
  });
  floorObjects = [];

  // 创建3个楼层：1楼、2楼、3楼
  const floorConfigs = [
    { height: 0, name: '1楼', color: 0xe8f5e8 }, // 浅绿色
    { height: 3, name: '2楼', color: 0xe3f2fd }, // 浅蓝色
    { height: 6, name: '3楼', color: 0xfce4ec }  // 浅粉色
  ];

  floorConfigs.forEach(config => {
    const floor = createFloor(config.height, config.name, config.color);
    scene.add(floor);
    floorObjects.push(floor);
  });

  // 初始显示当前楼层
  updateFloorVisibility();
};

// 创建单个楼层
const createFloor = (height, name, color) => {
  const floorGroup = new THREE.Group();

  // 楼层平面 - 改进外观
  const floorGeometry = new THREE.PlaneGeometry(20, 20);
  
  // 创建更丰富的地板材质 - 带纹理效果
  const floorMaterial = new THREE.MeshStandardMaterial({
    color: color,
    roughness: 0.8,
    metalness: 0.1,
    side: THREE.DoubleSide
  });
  
  const floor = new THREE.Mesh(floorGeometry, floorMaterial);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = height;
  floor.receiveShadow = true;
  floorGroup.add(floor);

  // 楼层边框
  const borderGeometry = new THREE.EdgesGeometry(floorGeometry);
  const borderMaterial = new THREE.LineBasicMaterial({ color: 0x999999 });
  const border = new THREE.LineSegments(borderGeometry, borderMaterial);
  border.rotation.x = -Math.PI / 2;
  border.position.y = height + 0.01;
  floorGroup.add(border);

  // 删除地板网格线
  // const gridHelper = new THREE.GridHelper(20, 20, 0xcccccc, 0xeeeeee);
  // gridHelper.rotation.x = -Math.PI / 2;
  // gridHelper.position.y = height + 0.02;
  // floorGroup.add(gridHelper);

  // 楼层标签 - 现代化设计
  const labelCanvas = document.createElement('canvas');
  const ctx = labelCanvas.getContext('2d');
  labelCanvas.width = 200;
  labelCanvas.height = 60;
  
  // 绘制渐变背景
  const gradient = ctx.createLinearGradient(0, 0, 0, labelCanvas.height);
  gradient.addColorStop(0, '#409eff');
  gradient.addColorStop(1, '#66b1ff');
  
  // 绘制圆角背景
  ctx.beginPath();
  const radius = 10;
  ctx.moveTo(radius, 0);
  ctx.lineTo(labelCanvas.width - radius, 0);
  ctx.arc(labelCanvas.width - radius, radius, radius, 1.5 * Math.PI, 0);
  ctx.lineTo(labelCanvas.width, labelCanvas.height - radius);
  ctx.arc(labelCanvas.width - radius, labelCanvas.height - radius, radius, 0, 0.5 * Math.PI);
  ctx.lineTo(radius, labelCanvas.height);
  ctx.arc(radius, labelCanvas.height - radius, radius, 0.5 * Math.PI, Math.PI);
  ctx.lineTo(0, radius);
  ctx.arc(radius, radius, radius, Math.PI, 1.5 * Math.PI);
  ctx.closePath();
  ctx.fillStyle = gradient;
  ctx.fill();
  
  // 绘制高光
  ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
  ctx.fillRect(0, 0, labelCanvas.width, labelCanvas.height / 2);
  
  // 绘制文字阴影
  ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
  ctx.font = 'bold 24px Arial';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(name, labelCanvas.width / 2 + 1, labelCanvas.height / 2 + 1);
  
  // 绘制文字
  ctx.fillStyle = 'white';
  ctx.font = 'bold 24px Arial';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(name, labelCanvas.width / 2, labelCanvas.height / 2);
  
  const labelTexture = new THREE.CanvasTexture(labelCanvas);
  const labelMaterial = new THREE.SpriteMaterial({ map: labelTexture });
  const labelSprite = new THREE.Sprite(labelMaterial);
  labelSprite.position.set(0, height + 0.2, 0);
  labelSprite.scale.set(2.5, 0.75, 1);
  floorGroup.add(labelSprite);

  // 添加柱子装饰
  const pillarGeometry = new THREE.CylinderGeometry(0.3, 0.3, 2.5, 16);
  const pillarMaterial = new THREE.MeshStandardMaterial({
    color: 0xdddddd,
    roughness: 0.7,
    metalness: 0.2
  });
  
  // 柱子位置
  const pillarPositions = [
    { x: -8, z: -8 },
    { x: 8, z: -8 },
    { x: -8, z: 8 },
    { x: 8, z: 8 }
  ];
  
  pillarPositions.forEach(pos => {
    const pillar = new THREE.Mesh(pillarGeometry, pillarMaterial);
    pillar.position.set(pos.x, height + 1.25, pos.z);
    pillar.castShadow = true;
    floorGroup.add(pillar);
  });

  // 获取楼层号
  const floorNumber = parseInt(name.charAt(0));
  
  // 创建房间
  createRooms(floorGroup, floorNumber, height);

  return floorGroup;
};

// 创建房间
const createRooms = (parent, floorNumber, floorHeight) => {
  // 房间配置
  const rooms = [
    { x: -5, z: -5, width: 6, depth: 6, number: `${floorNumber}01` },
    { x: 5, z: -5, width: 6, depth: 6, number: `${floorNumber}02` },
    { x: -5, z: 5, width: 6, depth: 6, number: `${floorNumber}03` },
    { x: 5, z: 5, width: 6, depth: 6, number: `${floorNumber}04` }
  ];

  rooms.forEach(room => {
    addRoom(parent, room, floorHeight);
  });
};

// 添加单个房间
const addRoom = (parent, room, floorHeight) => {
  const roomGroup = new THREE.Group();
  
  // 房间墙壁高度和厚度
  const wallHeight = 2.5;
  const wallThickness = 0.2;
  
  // 创建更丰富的材质
  // 墙壁材质 - 白色乳胶漆
  const wallMaterial = new THREE.MeshStandardMaterial({
    color: 0xf8f8f8,
    roughness: 0.8,
    metalness: 0.1
  });
  
  // 地板材质 - 木质地板
  const floorMaterial = new THREE.MeshStandardMaterial({
    color: 0xc29e6d,
    roughness: 0.7,
    metalness: 0.05
  });
  
  // 天花板材质 - 石膏板
  const ceilingMaterial = new THREE.MeshStandardMaterial({
    color: 0xf5f5f5,
    roughness: 0.9,
    metalness: 0.0
  });
  
  // 门材质 - 木门
  const doorMaterial = new THREE.MeshStandardMaterial({
    color: 0x8b4513,
    roughness: 0.8,
    metalness: 0.1
  });
  
  // 玻璃材质 - 半透明
  const glassMaterial = new THREE.MeshStandardMaterial({
    color: 0x87ceeb,
    transparent: true,
    opacity: 0.3,
    roughness: 0.1,
    metalness: 0.1
  });
  
  // 窗框材质
  const windowFrameMaterial = new THREE.MeshStandardMaterial({
    color: 0x333333,
    roughness: 0.6,
    metalness: 0.2
  });
  
  // 房间地板
  const floorGeometry = new THREE.PlaneGeometry(room.width, room.depth);
  const floor = new THREE.Mesh(floorGeometry, floorMaterial);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(room.x, floorHeight + 0.01, room.z);
  floor.receiveShadow = true;
  roomGroup.add(floor);
  
  // 房间天花板
  const ceilingGeometry = new THREE.PlaneGeometry(room.width, room.depth);
  const ceiling = new THREE.Mesh(ceilingGeometry, ceilingMaterial);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(room.x, floorHeight + wallHeight, room.z);
  ceiling.receiveShadow = true;
  roomGroup.add(ceiling);
  
  // 墙壁 - 后墙（靠近Z轴负方向）
  // 后墙将被分为三部分，中间留出窗户位置
  const backWallHeight = wallHeight;
  const windowWidth = 2.0;
  const windowHeight = 1.5;
  const windowY = floorHeight + (wallHeight - windowHeight) / 2;
  
  // 后墙上半部分
  const backWallTopGeometry = new THREE.BoxGeometry(room.width, (wallHeight - windowHeight) / 2, wallThickness);
  const backWallTop = new THREE.Mesh(backWallTopGeometry, wallMaterial);
  backWallTop.position.set(room.x, floorHeight + wallHeight - (wallHeight - windowHeight) / 4, room.z - room.depth / 2);
  backWallTop.castShadow = true;
  roomGroup.add(backWallTop);
  
  // 后墙下半部分
  const backWallBottomGeometry = new THREE.BoxGeometry(room.width, (wallHeight - windowHeight) / 2, wallThickness);
  const backWallBottom = new THREE.Mesh(backWallBottomGeometry, wallMaterial);
  backWallBottom.position.set(room.x, floorHeight + (wallHeight - windowHeight) / 4, room.z - room.depth / 2);
  backWallBottom.castShadow = true;
  roomGroup.add(backWallBottom);
  
  // 后墙左侧部分（窗户两侧）
  const backWallLeftGeometry = new THREE.BoxGeometry((room.width - windowWidth) / 2, windowHeight, wallThickness);
  const backWallLeft = new THREE.Mesh(backWallLeftGeometry, wallMaterial);
  backWallLeft.position.set(room.x - (room.width + windowWidth) / 4, windowY, room.z - room.depth / 2);
  backWallLeft.castShadow = true;
  roomGroup.add(backWallLeft);
  
  // 后墙右侧部分
  const backWallRightGeometry = new THREE.BoxGeometry((room.width - windowWidth) / 2, windowHeight, wallThickness);
  const backWallRight = new THREE.Mesh(backWallRightGeometry, wallMaterial);
  backWallRight.position.set(room.x + (room.width + windowWidth) / 4, windowY, room.z - room.depth / 2);
  backWallRight.castShadow = true;
  roomGroup.add(backWallRight);
  
  // 添加窗户
  // 窗户玻璃
  const windowGeometry = new THREE.PlaneGeometry(windowWidth, windowHeight);
  const windowGlass = new THREE.Mesh(windowGeometry, glassMaterial);
  windowGlass.position.set(room.x, windowY, room.z - room.depth / 2 + wallThickness * 0.5);
  windowGlass.receiveShadow = true;
  roomGroup.add(windowGlass);
  
  // 窗户框架 - 水平
  const windowFrameHGeometry = new THREE.BoxGeometry(windowWidth + 0.2, 0.1, wallThickness * 2);
  const windowFrameHTop = new THREE.Mesh(windowFrameHGeometry, windowFrameMaterial);
  windowFrameHTop.position.set(room.x, windowY + windowHeight / 2 + 0.05, room.z - room.depth / 2);
  roomGroup.add(windowFrameHTop);
  
  const windowFrameHBottom = new THREE.Mesh(windowFrameHGeometry, windowFrameMaterial);
  windowFrameHBottom.position.set(room.x, windowY - windowHeight / 2 - 0.05, room.z - room.depth / 2);
  roomGroup.add(windowFrameHBottom);
  
  // 窗户框架 - 垂直
  const windowFrameVGeometry = new THREE.BoxGeometry(0.1, windowHeight + 0.2, wallThickness * 2);
  const windowFrameVLeft = new THREE.Mesh(windowFrameVGeometry, windowFrameMaterial);
  windowFrameVLeft.position.set(room.x - windowWidth / 2 - 0.05, windowY, room.z - room.depth / 2);
  roomGroup.add(windowFrameVLeft);
  
  const windowFrameVRight = new THREE.Mesh(windowFrameVGeometry, windowFrameMaterial);
  windowFrameVRight.position.set(room.x + windowWidth / 2 + 0.05, windowY, room.z - room.depth / 2);
  roomGroup.add(windowFrameVRight);
  
  // 左墙（靠近X轴负方向）
  const leftWallGeometry = new THREE.BoxGeometry(wallThickness, wallHeight, room.depth);
  const leftWall = new THREE.Mesh(leftWallGeometry, wallMaterial);
  leftWall.position.set(room.x - room.width / 2, floorHeight + wallHeight / 2, room.z);
  leftWall.castShadow = true;
  roomGroup.add(leftWall);
  
  // 右墙（靠近X轴正方向）
  const rightWallGeometry = new THREE.BoxGeometry(wallThickness, wallHeight, room.depth);
  const rightWall = new THREE.Mesh(rightWallGeometry, wallMaterial);
  rightWall.position.set(room.x + room.width / 2, floorHeight + wallHeight / 2, room.z);
  rightWall.castShadow = true;
  roomGroup.add(rightWall);
  
  // 墙壁 - 前墙（靠近Z轴正方向）
  // 前墙将被分为三部分，中间留出门口位置
  const doorWidth = 1.2;
  const doorHeight = 2.0;
  const doorY = floorHeight + doorHeight / 2;
  
  // 前墙上半部分
  const frontWallTopGeometry = new THREE.BoxGeometry(room.width, wallHeight - doorHeight, wallThickness);
  const frontWallTop = new THREE.Mesh(frontWallTopGeometry, wallMaterial);
  frontWallTop.position.set(room.x, floorHeight + doorHeight + (wallHeight - doorHeight) / 2, room.z + room.depth / 2);
  frontWallTop.castShadow = true;
  roomGroup.add(frontWallTop);
  
  // 前墙左侧部分
  const frontWallLeftGeometry = new THREE.BoxGeometry((room.width - doorWidth) / 2, doorHeight, wallThickness);
  const frontWallLeft = new THREE.Mesh(frontWallLeftGeometry, wallMaterial);
  frontWallLeft.position.set(room.x - (room.width + doorWidth) / 4, doorY, room.z + room.depth / 2);
  frontWallLeft.castShadow = true;
  roomGroup.add(frontWallLeft);
  
  // 前墙右侧部分
  const frontWallRightGeometry = new THREE.BoxGeometry((room.width - doorWidth) / 2, doorHeight, wallThickness);
  const frontWallRight = new THREE.Mesh(frontWallRightGeometry, wallMaterial);
  frontWallRight.position.set(room.x + (room.width + doorWidth) / 4, doorY, room.z + room.depth / 2);
  frontWallRight.castShadow = true;
  roomGroup.add(frontWallRight);
  
  // 添加门
  const doorGeometry = new THREE.PlaneGeometry(doorWidth, doorHeight);
  const door = new THREE.Mesh(doorGeometry, doorMaterial);
  door.position.set(room.x, doorY, room.z + room.depth / 2 - wallThickness * 0.5);
  door.rotation.y = -Math.PI / 20; // 门稍微打开一点
  door.castShadow = true;
  roomGroup.add(door);
  
  // 添加室内家具和装饰
  // 床材质
  const bedMaterial = new THREE.MeshStandardMaterial({
    color: 0x8b4513,
    roughness: 0.7,
    metalness: 0.1
  });
  
  const mattressMaterial = new THREE.MeshStandardMaterial({
    color: 0xfff0f5,
    roughness: 0.8,
    metalness: 0.0
  });
  
  // 床头柜材质
  const nightstandMaterial = new THREE.MeshStandardMaterial({
    color: 0x8b4513,
    roughness: 0.7,
    metalness: 0.1
  });
  
  // 台灯材质
  const lampMaterial = new THREE.MeshStandardMaterial({
    color: 0x333333,
    roughness: 0.6,
    metalness: 0.3
  });
  
  const lampShadeMaterial = new THREE.MeshStandardMaterial({
    color: 0xffffe0,
    roughness: 0.8,
    metalness: 0.0,
    transparent: true,
    opacity: 0.8
  });
  
  // 创建床
  const bedFrameWidth = 2.0;
  const bedFrameDepth = 1.0;
  const bedFrameHeight = 0.3;
  
  // 床架
  const bedFrameGeometry = new THREE.BoxGeometry(bedFrameWidth, bedFrameHeight, bedFrameDepth);
  const bedFrame = new THREE.Mesh(bedFrameGeometry, bedMaterial);
  bedFrame.position.set(room.x, floorHeight + bedFrameHeight / 2, room.z - room.depth / 4);
  bedFrame.castShadow = true;
  roomGroup.add(bedFrame);
  
  // 床垫
  const mattressGeometry = new THREE.BoxGeometry(bedFrameWidth - 0.2, 0.1, bedFrameDepth - 0.2);
  const mattress = new THREE.Mesh(mattressGeometry, mattressMaterial);
  mattress.position.set(room.x, floorHeight + bedFrameHeight + 0.05, room.z - room.depth / 4);
  mattress.castShadow = true;
  roomGroup.add(mattress);
  
  // 枕头
  const pillowGeometry = new THREE.BoxGeometry(0.4, 0.2, 0.6);
  const pillow = new THREE.Mesh(pillowGeometry, mattressMaterial);
  pillow.position.set(room.x + 0.5, floorHeight + bedFrameHeight + 0.15, room.z - room.depth / 4 + 0.3);
  roomGroup.add(pillow);
  
  const pillow2 = new THREE.Mesh(pillowGeometry, mattressMaterial);
  pillow2.position.set(room.x - 0.5, floorHeight + bedFrameHeight + 0.15, room.z - room.depth / 4 + 0.3);
  roomGroup.add(pillow2);
  
  // 床头柜
  const nightstandWidth = 0.5;
  const nightstandDepth = 0.5;
  const nightstandHeight = 0.4;
  
  const nightstandGeometry = new THREE.BoxGeometry(nightstandWidth, nightstandHeight, nightstandDepth);
  const nightstand = new THREE.Mesh(nightstandGeometry, nightstandMaterial);
  nightstand.position.set(room.x + bedFrameWidth / 2 + 0.3, floorHeight + nightstandHeight / 2, room.z - room.depth / 4);
  nightstand.castShadow = true;
  roomGroup.add(nightstand);
  
  // 台灯
  // 台灯底座
  const lampBaseGeometry = new THREE.CylinderGeometry(0.1, 0.15, 0.1, 16);
  const lampBase = new THREE.Mesh(lampBaseGeometry, lampMaterial);
  lampBase.position.set(room.x + bedFrameWidth / 2 + 0.3, floorHeight + nightstandHeight + 0.05, room.z - room.depth / 4);
  lampBase.castShadow = true;
  roomGroup.add(lampBase);
  
  // 台灯杆
  const lampPoleGeometry = new THREE.CylinderGeometry(0.02, 0.02, 0.5, 8);
  const lampPole = new THREE.Mesh(lampPoleGeometry, lampMaterial);
  lampPole.position.set(room.x + bedFrameWidth / 2 + 0.3, floorHeight + nightstandHeight + 0.3, room.z - room.depth / 4);
  lampPole.castShadow = true;
  roomGroup.add(lampPole);
  
  // 台灯灯罩
  const lampShadeGeometry = new THREE.ConeGeometry(0.2, 0.3, 16);
  const lampShade = new THREE.Mesh(lampShadeGeometry, lampShadeMaterial);
  lampShade.position.set(room.x + bedFrameWidth / 2 + 0.3, floorHeight + nightstandHeight + 0.5, room.z - room.depth / 4);
  lampShade.castShadow = true;
  roomGroup.add(lampShade);
  
  // 台灯灯泡（发光效果）
  const lampBulbGeometry = new THREE.SphereGeometry(0.05, 16, 16);
  const lampBulbMaterial = new THREE.MeshStandardMaterial({
    color: 0xffffcc,
    emissive: 0xffffcc,
    emissiveIntensity: 0.5,
    roughness: 0.1,
    metalness: 0.0
  });
  const lampBulb = new THREE.Mesh(lampBulbGeometry, lampBulbMaterial);
  lampBulb.position.set(room.x + bedFrameWidth / 2 + 0.3, floorHeight + nightstandHeight + 0.5, room.z - room.depth / 4);
  roomGroup.add(lampBulb);
  
  // 房间号码 - 现代化设计
  const roomNumberCanvas = document.createElement('canvas');
  const roomNumberCtx = roomNumberCanvas.getContext('2d');
  roomNumberCanvas.width = 140;
  roomNumberCanvas.height = 60;
  
  // 绘制渐变背景
  const gradient = roomNumberCtx.createLinearGradient(0, 0, 0, roomNumberCanvas.height);
  gradient.addColorStop(0, '#409eff');
  gradient.addColorStop(1, '#66b1ff');
  roomNumberCtx.fillStyle = gradient;
  roomNumberCtx.fillRect(0, 0, roomNumberCanvas.width, roomNumberCanvas.height);
  
  // 绘制圆角
  roomNumberCtx.beginPath();
  const radius = 8;
  roomNumberCtx.moveTo(radius, 0);
  roomNumberCtx.lineTo(roomNumberCanvas.width - radius, 0);
  roomNumberCtx.arc(roomNumberCanvas.width - radius, radius, radius, 1.5 * Math.PI, 0);
  roomNumberCtx.lineTo(roomNumberCanvas.width, roomNumberCanvas.height - radius);
  roomNumberCtx.arc(roomNumberCanvas.width - radius, roomNumberCanvas.height - radius, radius, 0, 0.5 * Math.PI);
  roomNumberCtx.lineTo(radius, roomNumberCanvas.height);
  roomNumberCtx.arc(radius, roomNumberCanvas.height - radius, radius, 0.5 * Math.PI, Math.PI);
  roomNumberCtx.lineTo(0, radius);
  roomNumberCtx.arc(radius, radius, radius, Math.PI, 1.5 * Math.PI);
  roomNumberCtx.closePath();
  roomNumberCtx.fillStyle = gradient;
  roomNumberCtx.fill();
  
  // 绘制高光效果
  roomNumberCtx.fillStyle = 'rgba(255, 255, 255, 0.3)';
  roomNumberCtx.fillRect(0, 0, roomNumberCanvas.width, roomNumberCanvas.height / 2);
  
  // 绘制文字阴影
  roomNumberCtx.fillStyle = 'rgba(0, 0, 0, 0.3)';
  roomNumberCtx.font = 'bold 30px Arial';
  roomNumberCtx.textAlign = 'center';
  roomNumberCtx.textBaseline = 'middle';
  roomNumberCtx.fillText(room.number, roomNumberCanvas.width / 2 + 1, roomNumberCanvas.height / 2 + 1);
  
  // 绘制文字
  roomNumberCtx.fillStyle = 'white';
  roomNumberCtx.font = 'bold 30px Arial';
  roomNumberCtx.textAlign = 'center';
  roomNumberCtx.textBaseline = 'middle';
  roomNumberCtx.fillText(room.number, roomNumberCanvas.width / 2, roomNumberCanvas.height / 2);
  
  const roomNumberTexture = new THREE.CanvasTexture(roomNumberCanvas);
  const roomNumberMaterial = new THREE.SpriteMaterial({ map: roomNumberTexture });
  const roomNumberSprite = new THREE.Sprite(roomNumberMaterial);
  roomNumberSprite.position.set(room.x, floorHeight + 2.8, room.z - room.depth / 2 - 0.5);
  roomNumberSprite.scale.set(1.75, 0.9, 1);
  roomGroup.add(roomNumberSprite);
  
  // 存储房间对象，用于交互
  roomGroup.userData = { type: 'room', roomNumber: room.number };
  rooms.push(roomGroup);
  
  parent.add(roomGroup);
};

// 更新老人标记
const updateResidentMarkers = () => {
  // 清除现有标记
  residentMarkers.forEach(marker => {
    scene.remove(marker);
  });
  residentMarkers = [];

  // 添加新标记
  props.residents.forEach(resident => {
    try {
      // 确保resident有必要的字段，且状态为入住
      if (!resident || !resident.name || !resident.room_number || resident.status !== '入住') {
        console.warn('老人数据不完整或未入住:', resident);
        return;
      }
      
      // 提取房间号和楼层号
      const roomNumber = String(resident.room_number);
      const floor = parseInt(roomNumber[0]) || 1;
      
      // 只显示当前楼层的老人
      if (floor !== currentFloor.value) return;
      
      // 提取房间编号（最后两位）
      const roomId = roomNumber.slice(-2);
      
      // 获取房间位置
      const position = roomPositionMap[roomId] || { x: 0, z: 0 };
      
      // 根据楼层设置高度
      const y = (currentFloor.value - 1) * 3 + 0.8;
      
      // 创建老人标记
      const marker = createResidentMarker(resident, position.x, y, position.z);
      scene.add(marker);
      residentMarkers.push(marker);
      
    } catch (error) {
      console.error('创建老人标记失败:', error, resident);
    }
  });
  
  console.log(`已更新${residentMarkers.length}个老人标记`);
};

// 创建老人标记
const createResidentMarker = (resident, x, y, z) => {
  const markerGroup = new THREE.Group();
  
  // 标记底座 - 圆柱体
  const baseGeometry = new THREE.CylinderGeometry(0.6, 0.6, 0.3, 16);
  const baseMaterial = new THREE.MeshStandardMaterial({ color: 0x409eff });
  const base = new THREE.Mesh(baseGeometry, baseMaterial);
  base.position.set(x, y - 0.15, z);
  base.castShadow = true;
  base.receiveShadow = true;
  markerGroup.add(base);
  
  // 标记球体 - 表示老人位置
  const sphereGeometry = new THREE.SphereGeometry(0.45, 16, 16);
  // 根据风险等级设置颜色
  const riskLevel = resident.risk_level || 'low';
  const riskColor = riskLevel === 'high' ? 0xf56c6c : 
                    riskLevel === 'medium' ? 0xe6a23c : 0x67c23a;
  const sphereMaterial = new THREE.MeshStandardMaterial({ 
    color: riskColor,
    emissive: riskColor,
    emissiveIntensity: 0.2
  });
  const sphere = new THREE.Mesh(sphereGeometry, sphereMaterial);
  sphere.position.set(x, y + 0.3, z);
  sphere.castShadow = true;
  markerGroup.add(sphere);
  
  // 老人信息标签
  const infoCanvas = document.createElement('canvas');
  const infoCtx = infoCanvas.getContext('2d');
  infoCanvas.width = 200;
  infoCanvas.height = 80;
  
  // 绘制背景
  infoCtx.fillStyle = 'rgba(255, 255, 255, 0.98)';
  infoCtx.fillRect(0, 0, infoCanvas.width, infoCanvas.height);
  
  // 绘制边框
  infoCtx.strokeStyle = '#409eff';
  infoCtx.lineWidth = 2;
  infoCtx.strokeRect(0, 0, infoCanvas.width, infoCanvas.height);
  
  // 绘制姓名
  infoCtx.fillStyle = '#333';
  infoCtx.font = 'bold 20px Arial';
  infoCtx.textAlign = 'center';
  infoCtx.fillText(resident.name, infoCanvas.width / 2, 30);
  
  // 绘制房间和床位信息
  const roomInfo = `${resident.room_number}-${resident.bed_number || '未知'}`;
  infoCtx.font = '14px Arial';
  infoCtx.fillStyle = '#666';
  infoCtx.fillText(`房间: ${roomInfo}`, infoCanvas.width / 2, 55);
  
  // 绘制风险等级
  infoCtx.fillStyle = riskColor;
  infoCtx.font = 'bold 14px Arial';
  const riskText = riskLevel === 'high' ? '高风险' : riskLevel === 'medium' ? '中风险' : '低风险';
  infoCtx.fillText(`风险: ${riskText}`, infoCanvas.width / 2, 75);
  
  const infoTexture = new THREE.CanvasTexture(infoCanvas);
  const infoMaterial = new THREE.SpriteMaterial({ map: infoTexture });
  const infoSprite = new THREE.Sprite(infoMaterial);
  infoSprite.position.set(x, y + 1.5, z);
  infoSprite.scale.set(2.5, 1, 1);
  markerGroup.add(infoSprite);
  
  return markerGroup;
};

// 切换楼层
const toggleFloor = () => {
  // 循环切换楼层：1→2→3→1
  currentFloor.value = currentFloor.value === 1 ? 2 : currentFloor.value === 2 ? 3 : 1;
  updateFloorVisibility();
  updateResidentMarkers();
  resetCamera();
  console.log('切换到', currentFloor.value, '楼');
};

// 更新楼层可见性
const updateFloorVisibility = () => {
  floorObjects.forEach((floor, index) => {
    floor.visible = index === (currentFloor.value - 1);
  });
};

// 重置相机位置
const resetCamera = () => {
  // 根据当前楼层调整相机位置
  const lookAtY = (currentFloor.value - 1) * 3;
  
  camera.position.set(15, 15, 15);
  camera.lookAt(0, lookAtY, 0);
  controls.target.set(0, lookAtY, 0);
  controls.update();
};

// 窗口大小变化处理
const onWindowResize = () => {
  if (!sceneRef.value || !camera || !renderer) return;
  
  camera.aspect = sceneRef.value.clientWidth / sceneRef.value.clientHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(sceneRef.value.clientWidth, sceneRef.value.clientHeight);
};

// 动画循环
const animate = () => {
  animationId = requestAnimationFrame(animate);
  controls.update();
  
  // 更新射线投射器
  raycaster.setFromCamera(mouse, camera);
  
  // 检测与房间的相交
  const intersects = raycaster.intersectObjects(rooms, true);
  
  // 处理悬停效果
  let currentHoveredRoom = null;
  for (let intersect of intersects) {
    let parent = intersect.object.parent;
    while (parent && parent.userData.type !== 'room') {
      parent = parent.parent;
    }
    if (parent && parent.userData.type === 'room') {
      currentHoveredRoom = parent;
      break;
    }
  }
  
  if (currentHoveredRoom !== hoveredRoom) {
    // 重置之前的高亮状态
    if (hoveredRoom) {
      resetRoomHighlight();
    }
    
    // 高亮当前悬停的房间
    if (currentHoveredRoom) {
      highlightRoom(currentHoveredRoom);
    }
    
    hoveredRoom = currentHoveredRoom;
  }
  
  renderer.render(scene, camera);
};

// 监听老人数据变化
watch(() => props.residents, () => {
  console.log('老人数据更新，共', props.residents.length, '位老人');
  updateResidentMarkers();
}, { deep: true });

// 监听当前楼层变化
watch(currentFloor, (newFloor) => {
  console.log('当前楼层:', newFloor);
});

// 初始化
onMounted(() => {
  console.log('初始化3D场景');
  initScene();
});

// 清理资源
onUnmounted(() => {
  if (animationId) {
    cancelAnimationFrame(animationId);
  }
  window.removeEventListener('resize', onWindowResize);
  if (controls) {
    controls.dispose();
  }
  if (renderer) {
    renderer.dispose();
  }
  if (sceneRef.value && sceneRef.value.children.length > 0) {
    sceneRef.value.innerHTML = '';
  }
  console.log('清理3D场景资源');
});
</script>

<style scoped>
.building-scene-container {
  position: relative;
  width: 100%;
  height: 100%;
  background: #f5f7fa;
  border-radius: 8px;
  overflow: hidden;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
}

.scene {
  width: 100%;
  height: 100%;
}

.scene-info {
  position: absolute;
  top: 16px;
  left: 16px;
  z-index: 10;
  background: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(10px);
  padding: 10px 16px;
  border-radius: 4px;
  border: 1px solid #dcdfe6;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
}

.scene-title {
  font-size: 16px;
  font-weight: bold;
  color: #333;
  margin-bottom: 4px;
}

.scene-stats {
  font-size: 13px;
  color: #666;
}

.scene-controls {
  position: absolute;
  bottom: 16px;
  left: 16px;
  display: flex;
  gap: 10px;
  z-index: 10;
}

.scene-controls .el-button {
  background: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(10px);
  border: 1px solid #dcdfe6;
  font-size: 13px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
  transition: all 0.3s ease;
}

.scene-controls .el-button:hover {
  background: #409eff;
  color: white;
  border-color: #409eff;
}
</style>