// 经度用于真太阳时，时区用于换算出生的绝对时刻（含历史夏令时）
const CN = 'Asia/Shanghai'
const list = `北京 116.41|天津 117.20|上海 121.47|重庆 106.55|石家庄 114.51|唐山 118.18|保定 115.46|太原 112.55|大同 113.30|呼和浩特 111.75|包头 109.84|沈阳 123.43|大连 121.61|长春 125.32|哈尔滨 126.53|齐齐哈尔 123.95|南京 118.80|苏州 120.59|无锡 120.31|徐州 117.28|南通 120.89|扬州 119.41|杭州 120.16|宁波 121.55|温州 120.70|绍兴 120.58|金华 119.65|台州 121.42|合肥 117.23|芜湖 118.43|安庆 117.06|阜阳 115.81|福州 119.30|厦门 118.09|泉州 118.68|漳州 117.65|莆田 119.01|南昌 115.86|赣州 114.93|九江 116.00|济南 117.12|青岛 120.38|烟台 121.45|潍坊 119.16|临沂 118.36|济宁 116.59|郑州 113.63|洛阳 112.45|开封 114.31|南阳 112.53|信阳 114.09|武汉 114.31|宜昌 111.29|襄阳 112.12|荆州 112.24|黄冈 114.87|长沙 112.94|衡阳 112.57|岳阳 113.13|常德 111.70|株洲 113.13|广州 113.26|深圳 114.06|珠海 113.58|佛山 113.12|东莞 113.75|汕头 116.68|湛江 110.36|惠州 114.42|梅州 116.12|南宁 108.37|桂林 110.29|柳州 109.41|海口 110.20|三亚 109.51|成都 104.07|绵阳 104.68|宜宾 104.64|南充 106.11|达州 107.47|贵阳 106.63|遵义 106.93|昆明 102.83|大理 100.27|丽江 100.23|曲靖 103.80|拉萨 91.14|西安 108.94|宝鸡 107.24|汉中 107.02|延安 109.49|兰州 103.83|天水 105.72|西宁 101.78|银川 106.23|乌鲁木齐 87.62|喀什 75.99|伊宁 81.32`
const abroad = `香港 114.17 Asia/Hong_Kong|澳门 113.54 Asia/Macau|台北 121.56 Asia/Taipei|高雄 120.30 Asia/Taipei|新加坡 103.82 Asia/Singapore|吉隆坡 101.69 Asia/Kuala_Lumpur|曼谷 100.50 Asia/Bangkok|东京 139.69 Asia/Tokyo|大阪 135.50 Asia/Tokyo|首尔 126.98 Asia/Seoul|悉尼 151.21 Australia/Sydney|墨尔本 144.96 Australia/Melbourne|奥克兰 174.76 Pacific/Auckland|伦敦 -0.13 Europe/London|巴黎 2.35 Europe/Paris|柏林 13.40 Europe/Berlin|马德里 -3.70 Europe/Madrid|罗马 12.50 Europe/Rome|米兰 9.19 Europe/Rome|阿姆斯特丹 4.90 Europe/Amsterdam|莫斯科 37.62 Europe/Moscow|迪拜 55.27 Asia/Dubai|纽约 -74.01 America/New_York|波士顿 -71.06 America/New_York|多伦多 -79.38 America/Toronto|芝加哥 -87.63 America/Chicago|休斯敦 -95.37 America/Chicago|洛杉矶 -118.24 America/Los_Angeles|旧金山 -122.42 America/Los_Angeles|西雅图 -122.33 America/Los_Angeles|温哥华 -123.12 America/Vancouver`

export const CITIES = [...list.split('|'), ...abroad.split('|')].map((row) => {
  const [name, lng, tz = CN] = row.split(' ')
  return { name, lng: Number(lng), tz }
})
const index = new Map(CITIES.map((c) => [c.name, c]))
export const cityByName = (name) => index.get(String(name || '').trim().replace(/市$/, '')) || { ...index.get('北京'), name: String(name || '北京'), unknown: true }
export const isKnownCity = (name) => index.has(String(name || '').trim().replace(/市$/, ''))
