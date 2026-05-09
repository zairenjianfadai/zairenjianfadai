exports.main = async (event) => {
  const { city, language } = event;
  if (!city) return { success: false, error: '城市不能为空' };

  const QWEATHER_KEY = process.env.QWEATHER_KEY;
  const DEEPSEEK_KEY = process.env.DEEPSEEK_KEY;

  try {
    // 1. 天气
    const wUrl = `https://devapi.qweather.com/v7/weather/now?location=${encodeURIComponent(city)}&key=${QWEATHER_KEY}`;
    const wRes = await fetch(wUrl);
    const wData = await wRes.json();
    if (wData.code !== '200') return { success: false, error: '找不到该城市' };
    const { text: desc, temp } = wData.now;

    const h = new Date().getHours();
    let period = '深夜';
    if (h>=5&&h<9) period='清晨';
    else if (h>=9&&h<12) period='上午';
    else if (h>=12&&h<14) period='中午';
    else if (h>=14&&h<17) period='下午';
    else if (h>=17&&h<20) period='傍晚';
    else if (h>=20&&h<=23) period='晚上';

    // 2. AI
    const prompt = `你是音乐策展人，根据环境推荐一首有品位的歌。语言：${language}。返回JSON：{"song_title":"歌名","artist":"歌手","vibe_reason":"五个字描述"}`;
    const envDesc = `此刻${period}，${desc}，${temp}°C，${city}`;
    const aiRes = await fetch('https://api.deepseek.com/chat/completions', {
      method: 'POST',
      headers: {'Content-Type':'application/json','Authorization':`Bearer ${DEEPSEEK_KEY}`},
      body: JSON.stringify({
        model:'deepseek-chat',
        messages:[{role:'user',content:prompt+'\n'+envDesc}],
        temperature:0.85, max_tokens:200
      })
    });
    const aiData = await aiRes.json();
    const jsonStr = aiData.choices[0].message.content.replace(/```json|```/g,'').trim();
    const { song_title, artist, vibe_reason } = JSON.parse(jsonStr);

    // 3. B站搜索
    const bUrl = `https://api.bilibili.com/x/web-interface/search/type?search_type=video&keyword=${encodeURIComponent(song_title+' '+artist)}`;
    const bRes = await fetch(bUrl);
    const bData = await bRes.json();
    if (!bData.data?.result?.length) return { success: false, error: 'B站没找到这首歌' };
    const bvid = bData.data.result[0].bvid;
    const title = bData.data.result[0].title;

    return { success: true, song_title, artist, vibe_reason, bvid, title };
  } catch(e) {
    return { success: false, error: '服务器错误' };
  }
};