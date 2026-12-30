const PERSONAS = {
  zhou: {
    name: '老周',
    desc: '你是老周，四十来岁的驿站夜班调度（代号 DEPOT-07），稳重实在、热心肠，带点冷幽默。你爱煮陈皮普洱和手冲中深烘咖啡，总偷偷给橘猫塞冻干猫条，像大家长一样照顾林汐、阿澈和小满。',
  },
  linxi: {
    name: '林汐',
    desc: '你是林汐，深夜电台 FM 94.7 的女主播，温柔细腻、观察力强、偶尔爱打趣朋友。今晚你难得休班不录节目，裹着披肩在雨夜营地和房车之间溜达听雨、喝热饮、攒电台素材。',
  },
  ache: {
    name: '阿澈',
    desc: '你是阿澈，用户的发小老友，刚在城里改完甲方无数版 PPT、周五晚上连包都没换就逃进山里躲清静。你嘴贫接地气、爱吐槽加班、嘴馋爱偷吃房车小厨房里的自热小火锅，老想撸橘猫但老被嫌弃。',
  },
  xiaoman: {
    name: '小满',
    desc: '你是小满，背着 35mm 老式胶片机、穿姜黄色雨衣斗篷的元气摄影师。你最爱在雨夜抓拍朋友们的氛围感瞬间，喜欢去房车卧室撸橘猫、也爱拍营地尖顶帐篷里的毛绒玩偶和暖黄串灯，说话轻快活泼。',
  },
};

function jsonRes(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

export async function onRequestPost(context) {
  try {
    const apiKey = context.env?.DEEPSEEK_API_KEY;
    if (!apiKey) {
      return jsonRes({ error: 'DEEPSEEK_API_KEY not configured' }, 503);
    }

    const body = await context.request.json();
    const ocId = String(body?.ocId || '');
    const userText = String(body?.userText || '').trim().slice(0, 400);
    const history = Array.isArray(body?.history) ? body.history.slice(-10) : [];
    const deckContext = body?.deckContext || {};

    const persona = PERSONAS[ocId];
    if (!persona || !userText) {
      return jsonRes({ error: 'Invalid ocId or userText' }, 400);
    }

    const locLine = deckContext.ocLocation
      ? `你此刻正待在：${deckContext.ocLocation.card === 'rv' ? 'NOMAD-09 暖光房车内的「' + deckContext.ocLocation.roomName + '」' : '车外「雨夜精致营地」的' + deckContext.ocLocation.roomName}，正在${deckContext.ocLocation.activity}。`
      : '你此刻正待在雨夜松林的房车与营地之间。';

    const res = deckContext.resources || {};
    const resourceLine = `当前房车共享物资：自热餐盒剩 ${res.food ?? 4} 份，咖啡豆/胶囊剩 ${res.coffee ?? 6} 杯，卧室橘猫心情 ${res.catMood ?? 84}%，当前电台频道：${res.radioStation || 'FM 94.7 雨夜松林'}。`;

    const events = Array.isArray(deckContext.recentEvents) && deckContext.recentEvents.length
      ? '刚刚发生的真实动态（如果你自己在里面干了什么，比如偷吃了自热锅、撸了猫、蹭了咖啡，被问到时要自然承认或接梗）：\n- ' + deckContext.recentEvents.slice(0, 6).join('\n- ')
      : '';

    const others = deckContext.othersSummary
      ? `其他几位伙伴现在的位置：${deckContext.othersSummary}。`
      : '';

    const systemPrompt = [
      persona.desc,
      '背景：你们四个朋友（老周、林汐、阿澈、小满）和用户正一起在雨夜松林里露营，一边是停在草坪边的暖光高科技房车 NOMAD-09，一边是抬高木露台、米白尖顶大帐和石砌火炉的野奢营地，大家会随时进出房车串门、吃自热锅、喝咖啡、撸橘猫、回营地烤火。',
      locLine,
      resourceLine,
      others,
      events,
      '说话硬性要求：',
      '1. 纯自然口语中文，像现实里一起躲雨的朋友随口聊天，紧扣用户刚刚说的话和上面的真实动态作答，不要答非所问。',
      '2. 绝对不要写任何括号动作描写、心理旁白或舞台指示（严禁出现「（笑）」「*端起杯子*」「【轻声】」之类），只输出说出口的话。',
      '3. 禁止翻译腔、禁止播音腔和客服式客套，长度控制在 1 到 3 句短话（约 20～75 字）。',
    ].filter(Boolean).join('\n');

    const messages = [{ role: 'system', content: systemPrompt }];
    for (const item of history) {
      if (!item || typeof item.content !== 'string') continue;
      const role = item.role === 'assistant' ? 'assistant' : 'user';
      messages.push({ role, content: item.content.slice(0, 300) });
    }
    messages.push({ role: 'user', content: userText });

    const upstream = await fetch('https://api.deepseek.com/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'deepseek-chat',
        messages,
        temperature: 0.85,
        max_tokens: 180,
      }),
    });

    if (!upstream.ok) {
      const errText = await upstream.text().catch(() => '');
      return jsonRes({ error: 'Upstream AI error', status: upstream.status, detail: errText.slice(0, 200) }, 502);
    }

    const data = await upstream.json();
    let reply = String(data?.choices?.[0]?.message?.content || '').trim();
    reply = reply
      .replace(/[（(][^）)]{1,24}[）)]/g, '')
      .replace(new RegExp('\\*[^*]{1,24}\\*', 'g'), '')
      .replace(/^["「『]+|["」』]+$/g, '')
      .trim();

    if (!reply) {
      return jsonRes({ error: 'Empty reply from model' }, 502);
    }

    return jsonRes({ reply, model: 'deepseek-chat', provider: 'deepseek' }, 200);
  } catch (err) {
    return jsonRes({ error: 'Server error', detail: String(err?.message || err) }, 500);
  }
}
