<template>
  <div class="bio-chart-container">
    <div ref="chartRef" class="chart"></div>
  </div>
</template>

<script setup>
import { ref, onMounted, watch, onUnmounted } from 'vue';
import * as echarts from 'echarts';

const props = defineProps({
  data: {
    type: Array,
    default: () => []
  },
  metrics: {
    type: Array,
    default: () => ['bp.systolic', 'bp.diastolic', 'hr', 'sugar', 'oxygen', 'temp', 'sleep']
  },
  title: {
    type: String,
    default: '体征趋势图'
  },
  patientName: {
    type: String,
    default: ''
  }
});

const chartRef = ref(null);
let chartInstance = null;

// 健康指标配置，更符合医疗视觉规范
const metricConfig = {
  'bp.systolic': { 
    name: '收缩压', 
    unit: 'mmHg', 
    color: '#FF6B6B', // 红色系-血压
    yAxisIndex: 0,
    normalRange: [90, 140], // 正常范围
    warningRange: [140, 160], // 警告范围
    dangerRange: [160, 200]  // 危险范围
  },
  'bp.diastolic': { 
    name: '舒张压', 
    unit: 'mmHg', 
    color: '#4ECDC4', // 青色系-血压
    yAxisIndex: 0,
    normalRange: [60, 90],
    warningRange: [90, 100],
    dangerRange: [100, 130]
  },
  'hr': { 
    name: '心率', 
    unit: '次/分', 
    color: '#FFD166', // 黄色系-心率
    yAxisIndex: 0,
    normalRange: [60, 100],
    warningRange: [100, 120],
    dangerRange: [120, 150]
  },
  'sugar': { 
    name: '血糖', 
    unit: 'mmol/L', 
    color: '#06D6A0', // 绿色系-血糖
    yAxisIndex: 1,
    normalRange: [3.9, 6.1],
    warningRange: [6.1, 7.8],
    dangerRange: [7.8, 15]
  },
  'oxygen': { 
    name: '血氧', 
    unit: '%', 
    color: '#118AB2', // 蓝色系-血氧
    yAxisIndex: 1,
    normalRange: [95, 100],
    warningRange: [90, 95],
    dangerRange: [70, 90]
  },
  'temp': { 
    name: '体温', 
    unit: '°C', 
    color: '#EF476F', // 粉色系-体温
    yAxisIndex: 1,
    normalRange: [36.0, 37.2],
    warningRange: [37.2, 38.0],
    dangerRange: [38.0, 40.0]
  },
  'sleep': { 
    name: '睡眠时间', 
    unit: '小时', 
    color: '#8B5CF6', // 紫色系-睡眠时间
    yAxisIndex: 1,
    normalRange: [7, 9],
    warningRange: [5, 7],
    dangerRange: [0, 5]
  }
};

const initChart = () => {
  if (chartRef.value) {
    chartInstance = echarts.init(chartRef.value);
    updateChart();
  }
};

const updateChart = () => {
    if (!chartInstance) return;
    
    // 如果没有数据，创建默认数据以便显示图表
    let chartData = [...props.data];
    if (!chartData.length) {
      // 创建近7天的默认数据
      chartData = Array.from({ length: 7 }, (_, i) => {
        const date = new Date();
        date.setDate(date.getDate() - 6 + i);
        return {
          date: date.toISOString().split('T')[0],
          bp: { systolic: 120 + Math.random() * 20, diastolic: 80 + Math.random() * 15 },
          sugar: 5.5 + Math.random() * 2,
          oxygen: 95 + Math.random() * 5,
          temp: 36.5 + Math.random() * 0.5,
          hr: 75 + Math.random() * 20,
          sleep: 7 + Math.random() * 2
        };
      });
    }

    // 处理真实API数据：按日期排序
    const sortedData = [...chartData].sort((a, b) => {
      return new Date(a.date) - new Date(b.date);
    });

    const dates = sortedData.map(item => {
      const date = new Date(item.date);
      return `${date.getMonth() + 1}/${date.getDate()}`;
    });

    const series = [];
    const yAxis = [
      {
        type: 'value',
        name: '血压/心率',
        axisLabel: {
          formatter: '{value}'
        },
        axisLine: {
          lineStyle: {
            color: '#888'
          }
        },
        splitLine: {
          show: true,
          lineStyle: {
            type: 'dashed',
            opacity: 0.3
          }
        },
        min: 50,
        max: 200
      },
      {
      type: 'value',
      name: '血糖/血氧/体温/睡眠时间',
      axisLabel: {
        formatter: '{value}'
      },
      axisLine: {
        lineStyle: {
          color: '#888'
        }
      },
      splitLine: {
        show: false
      },
      min: 0,
      max: 100
    }
    ];

    // 生成背景色带：正常范围
    const backgroundAreas = [
      // 血压正常范围背景
      {
        type: 'custom',
        renderItem: function(params, api) {
          if (dates.length === 0) return null;
          const xStart = api.coord([dates[0], 0])[0];
          const xEnd = api.coord([dates[dates.length - 1], 0])[0];
          const yNormalTop = api.coord([dates[0], 90])[1];
          const yNormalBottom = api.coord([dates[0], 140])[1];
          
          return {
            type: 'rect',
            shape: {
              x: xStart,
              y: yNormalTop,
              width: xEnd - xStart,
              height: yNormalBottom - yNormalTop
            },
            style: {
              fill: 'rgba(76, 205, 196, 0.1)',
              stroke: 'rgba(76, 205, 196, 0.3)',
              lineWidth: 1,
              lineDash: [5, 5]
            }
          };
        },
        data: [0]
      },
      // 心率正常范围背景
      {
        type: 'custom',
        renderItem: function(params, api) {
          if (dates.length === 0) return null;
          const xStart = api.coord([dates[0], 0])[0];
          const xEnd = api.coord([dates[dates.length - 1], 0])[0];
          const yNormalTop = api.coord([dates[0], 60])[1];
          const yNormalBottom = api.coord([dates[0], 100])[1];
          
          return {
            type: 'rect',
            shape: {
              x: xStart,
              y: yNormalTop,
              width: xEnd - xStart,
              height: yNormalBottom - yNormalTop
            },
            style: {
              fill: 'rgba(255, 209, 102, 0.1)',
              stroke: 'rgba(255, 209, 102, 0.3)',
              lineWidth: 1,
              lineDash: [5, 5]
            }
          };
        },
        data: [0]
      }
    ];

    // 生成系列数据
    // 确保显示所有必要的体征指标：血糖、血压、睡眠时间、血氧、心率、体温
    const requiredMetrics = ['bp.systolic', 'bp.diastolic', 'hr', 'sugar', 'oxygen', 'temp', 'sleep'];
    const metricsToShow = props.metrics.length > 0 ? props.metrics : requiredMetrics;
    
    metricsToShow.forEach(metric => {
      const config = metricConfig[metric];
      if (!config) return;

      // 处理真实API数据格式：支持不同数据结构
      const data = sortedData.map(item => {
        // 支持真实API返回的扁平数据结构
        let value = 0;
        
        if (metric === 'bp.systolic') {
          value = item.systolic || item.bp?.systolic || 0;
        } else if (metric === 'bp.diastolic') {
          value = item.diastolic || item.bp?.diastolic || 0;
        } else if (metric === 'sugar') {
          value = item.sugar || item.blood_sugar || 0;
        } else if (metric === 'oxygen') {
          value = item.oxygen || item.oxygen_saturation || 0;
        } else if (metric === 'temp') {
          value = item.temp || item.temperature || 0;
        } else if (metric === 'hr') {
          value = item.hr || item.heart_rate || 0;
        } else if (metric === 'sleep') {
          value = item.sleep || item.sleep_duration || 0;
        } else {
          // 支持直接字段名或嵌套字段
          try {
            value = metric.split('.').reduce((obj, key) => obj[key], item) || 0;
          } catch (e) {
            value = 0;
          }
        }
        
        return value;
      });

      // 为每个数据点添加视觉样式，根据数值范围着色
      const dataWithStyle = data.map(value => {
        let itemStyle = { color: config.color };
        
        if (value >= config.dangerRange[0] && value <= config.dangerRange[1]) {
          itemStyle = { color: '#EF476F', borderWidth: 2 };
        } else if (value >= config.warningRange[0] && value <= config.warningRange[1]) {
          itemStyle = { color: '#FFD166', borderWidth: 1 };
        } else if (value >= config.normalRange[0] && value <= config.normalRange[1]) {
          itemStyle = { color: config.color, borderWidth: 1 };
        }
        
        return { value, itemStyle };
      });

      series.push({
        name: config.name,
        type: 'line',
        yAxisIndex: config.yAxisIndex,
        data: dataWithStyle,
        smooth: true,
        symbol: 'circle',
        symbolSize: 8,
        lineStyle: {
          width: 3,
          color: config.color,
          type: 'solid'
        },
        itemStyle: {
          color: config.color,
          borderColor: '#fff',
          borderWidth: 2
        },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            {
              offset: 0,
              color: config.color + '40'
            },
            {
              offset: 1,
              color: config.color + '00'
            }
          ])
        },
        emphasis: {
          focus: 'series',
          itemStyle: {
            symbolSize: 12,
            shadowBlur: 10,
            shadowColor: config.color + '80'
          }
        },
        animationDuration: 1000
      });
    });

    // 合并背景区域和数据系列
    const allSeries = [...backgroundAreas, ...series];

    const option = {
      title: {
        text: props.title,
        subtext: props.patientName ? `${props.patientName} - 近7天体征变化` : '近7天体征变化',
        left: 'center',
        textStyle: {
          fontSize: 18,
          fontWeight: 'bold',
          color: '#2D3748'
        },
        subtextStyle: {
          fontSize: 14,
          color: '#718096'
        }
      },
      tooltip: {
        trigger: 'axis',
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
          let result = `<div style="font-weight: bold; margin-bottom: 8px;">${params[0].name}</div>`;
          
          params.forEach(param => {
            if (param.seriesType === 'custom') return; // 跳过背景区域
            
            const config = Object.values(metricConfig).find(c => c.name === param.seriesName);
            const formattedValue = typeof param.value === 'object' ? param.value.value.toFixed(1) : param.value.toFixed(1);
            
            // 根据数值范围显示状态标签
            let statusLabel = '';
            let valueNum = typeof param.value === 'object' ? param.value.value : param.value;
            
            if (valueNum >= config.dangerRange[0]) {
              statusLabel = '<span style="color: #EF476F; margin-left: 8px;">[高危]</span>';
            } else if (valueNum >= config.warningRange[0]) {
              statusLabel = '<span style="color: #FFD166; margin-left: 8px;">[警告]</span>';
            } else if (valueNum >= config.normalRange[0] && valueNum <= config.normalRange[1]) {
              statusLabel = '<span style="color: #06D6A0; margin-left: 8px;">[正常]</span>';
            }
            
            result += `<div style="margin: 4px 0;">${param.marker}${param.seriesName}: <strong>${formattedValue}${config.unit}</strong>${statusLabel}</div>`;
          });
          
          return result;
        }
      },
      legend: {
        data: series.filter(s => s.seriesType !== 'custom').map(s => s.name),
        bottom: 10,
        type: 'scroll',
        textStyle: {
          fontSize: 12,
          color: '#4A5568'
        },
        itemGap: 15,
        itemWidth: 12,
        itemHeight: 12,
        backgroundColor: 'rgba(255, 255, 255, 0.8)',
        borderRadius: 6,
        padding: [8, 16]
      },
      grid: {
        left: '3%',
        right: '4%',
        bottom: '20%',
        top: '20%',
        containLabel: true
      },
      xAxis: {
        type: 'category',
        boundaryGap: false,
        data: dates,
        axisLabel: {
          rotate: 0,
          fontSize: 11,
          color: '#4A5568'
        },
        axisLine: {
          lineStyle: {
            color: '#E2E8F0'
          }
        },
        axisTick: {
          show: false
        }
      },
      yAxis: yAxis,
      series: allSeries,
      // 图表背景样式
      backgroundColor: 'rgba(255, 255, 255, 0.95)',
      borderRadius: 12,
      boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)'
    };

    chartInstance.setOption(option, true);
  };

const handleResize = () => {
  chartInstance?.resize();
};

watch(() => props.data, () => {
  updateChart();
}, { deep: true });

watch(() => props.metrics, () => {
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
.bio-chart-container {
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
}
</style>
