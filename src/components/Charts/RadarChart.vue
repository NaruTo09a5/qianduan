<template>
  <div class="radar-chart-container">
    <div ref="chartRef" class="chart"></div>
  </div>
</template>

<script setup>
import { ref, onMounted, watch, onUnmounted, computed } from 'vue';
import * as echarts from 'echarts';

const props = defineProps({
  data: {
    type: Object,
    default: () => ({
      name: '健康评分',
      values: [80, 75, 85, 70, 90, 85]
    })
  },
  indicators: {
    type: Array,
    default: () => [
      { name: '血压', max: 100 },
      { name: '血糖', max: 100 },
      { name: '血氧', max: 100 },
      { name: '体温', max: 100 },
      { name: '心率', max: 100 },
      { name: '睡眠质量', max: 100 }
    ]
  },
  title: {
    type: String,
    default: '健康综合评估'
  },
  patientName: {
    type: String,
    default: ''
  }
});

const chartRef = ref(null);
let chartInstance = null;

// 计算整体健康评分和状态
const healthStatus = computed(() => {
  // 处理真实API数据：确保values存在且为数组
  const values = Array.isArray(props.data.values) ? props.data.values : 
                 // 支持真实API返回的扁平数据结构
                 [props.data.bpScore, props.data.sugarScore, props.data.oxygenScore, 
                  props.data.tempScore, props.data.hrScore, props.data.sleepScore] || 
                 [80, 75, 85, 70, 90, 85];
  
  // 过滤掉无效值
  const validValues = values.filter(val => typeof val === 'number' && !isNaN(val));
  if (validValues.length === 0) {
    return { text: '一般', color: '#FFD166', bgColor: 'rgba(255, 209, 102, 0.1)' };
  }
  
  const avgScore = validValues.reduce((sum, val) => sum + val, 0) / validValues.length;
  
  if (avgScore >= 90) {
    return { text: '优秀', color: '#06D6A0', bgColor: 'rgba(6, 214, 160, 0.1)' };
  } else if (avgScore >= 80) {
    return { text: '良好', color: '#118AB2', bgColor: 'rgba(17, 138, 178, 0.1)' };
  } else if (avgScore >= 70) {
    return { text: '一般', color: '#FFD166', bgColor: 'rgba(255, 209, 102, 0.1)' };
  } else {
    return { text: '较差', color: '#EF476F', bgColor: 'rgba(239, 71, 95, 0.1)' };
  }
});

const initChart = () => {
  if (chartRef.value) {
    chartInstance = echarts.init(chartRef.value);
    updateChart();
  }
};

const updateChart = () => {
    if (!chartInstance) return;

    // 处理真实API数据：确保values存在且为数组
    const values = Array.isArray(props.data.values) ? props.data.values : 
                   // 支持真实API返回的扁平数据结构
                   [props.data.bpScore, props.data.sugarScore, props.data.oxygenScore, 
                    props.data.tempScore, props.data.hrScore, props.data.sleepScore] || 
                   [80, 75, 85, 70, 90, 85];
    
    // 过滤掉无效值
    const validValues = values.filter(val => typeof val === 'number' && !isNaN(val));
    const avgScore = validValues.length > 0 ? validValues.reduce((sum, val) => sum + val, 0) / validValues.length : 80;
    const status = healthStatus.value;

    // 根据健康状态动态调整颜色
    const baseColor = status.color;
    
    // 生成每个指标的评分状态
    const indicatorStatus = values.map((val) => {
      // 确保val是数字
      const score = typeof val === 'number' ? val : 80;
      if (score >= 90) return { status: '优秀', color: '#06D6A0' };
      if (score >= 80) return { status: '良好', color: '#118AB2' };
      if (score >= 70) return { status: '一般', color: '#FFD166' };
      return { status: '较差', color: '#EF476F' };
    });

  const option = {
    title: {
      text: props.title,
      subtext: props.patientName ? `${props.patientName} - 综合健康评分: ${avgScore.toFixed(1)}` : `综合健康评分: ${avgScore.toFixed(1)}`,
      left: 'center',
      textStyle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#2D3748'
      },
      subtextStyle: {
        fontSize: 14,
        color: baseColor,
        fontWeight: 'bold'
      }
    },
    tooltip: {
      trigger: 'item',
      backgroundColor: 'rgba(255, 255, 255, 0.95)',
      borderColor: '#E2E8F0',
      borderWidth: 1,
      borderRadius: 8,
      padding: 12,
      textStyle: {
        color: '#2D3748',
        fontSize: 13
      },
      formatter: function (params) {
        const indicator = props.indicators[params.dataIndex];
        const score = params.value;
        const status = indicatorStatus[params.dataIndex];
        
        return `
          <div style="font-weight: bold; margin-bottom: 4px;">${indicator.name}</div>
          <div style="display: flex; justify-content: space-between; align-items: center;">
            <span>评分:</span>
            <span style="color: ${status.color}; font-weight: bold;">${score}</span>
          </div>
          <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 2px;">
            <span>状态:</span>
            <span style="color: ${status.color}; font-weight: bold;">${status.status}</span>
          </div>
        `;
      }
    },
    radar: {
      indicator: props.indicators,
      radius: '65%',
      splitNumber: 4,
      scale: true, // 添加scale配置解决刻度可读性问题
      axisName: {
        color: '#4A5568',
        fontSize: 13,
        fontWeight: '500'
      },
      // 改进的背景色带，更符合医疗健康视觉
      splitArea: {
        areaStyle: {
          color: [
            'rgba(6, 214, 160, 0.2)', // 优秀区域-深绿色
            'rgba(17, 138, 178, 0.2)', // 良好区域-蓝色
            'rgba(255, 209, 102, 0.2)', // 一般区域-黄色
            'rgba(239, 71, 95, 0.2)'     // 较差区域-红色
          ]
        }
      },
      axisLine: {
        lineStyle: {
          color: '#CBD5E0',
          width: 1
        }
      },
      splitLine: {
        lineStyle: {
          color: '#E2E8F0',
          width: 1,
          type: 'dashed'
        }
      }
    },
    series: [
      {
        name: props.title,
        type: 'radar',
        data: [
          {
            value: values, // 使用处理后的values数组
            name: props.data.name,
            areaStyle: {
              color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                {
                  offset: 0,
                  color: baseColor + '60'
                },
                {
                  offset: 1,
                  color: baseColor + '10'
                }
              ])
            },
            lineStyle: {
              color: baseColor,
              width: 3,
              type: 'solid'
            },
            itemStyle: {
              color: baseColor,
              borderColor: '#fff',
              borderWidth: 3,
              shadowBlur: 8,
              shadowColor: baseColor + '80'
            },
            emphasis: {
              itemStyle: {
                symbolSize: 15,
                shadowBlur: 12,
                shadowColor: baseColor + 'A0'
              }
            },
            animationDuration: 1200
          }
        ]
      }
    ]
  };

  chartInstance.setOption(option, true);
};

const handleResize = () => {
  chartInstance?.resize();
};

watch(() => props.data, () => {
  updateChart();
}, { deep: true });

watch(() => props.indicators, () => {
  updateChart();
}, { deep: true });

watch(() => props.patientName, () => {
  updateChart();
});

onMounted(() => {
  initChart();
  window.addEventListener('resize', handleResize);
});

onUnmounted(() => {
  window.removeEventListener('resize', handleResize);
  chartInstance?.dispose();
});
</script>

<style scoped>
.radar-chart-container {
  position: relative;
  width: 100%;
  height: 100%;
}

.chart {
  width: 100%;
  height: 100%;
  min-height: 350px;
  border-radius: 12px;
  overflow: hidden;
  background: rgba(255, 255, 255, 0.95);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}
</style>
