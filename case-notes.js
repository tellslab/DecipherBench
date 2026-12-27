window.caseNotes = {
  reflection: {
    prompt: '手机始终在画面外。只看双眼的倒影，能判断拍摄者输入了哪组六位数吗？|The phone stays out of frame. Can you tell which six digits the person entered from the reflections in their eyes?',
    attachment: '双眼特写，画面里能看到屏幕的倒影。片段无声。|A silent close-up of both eyes with the screen reflected in them.',
    answer: '拍摄时预设的六位测试码。|A six-digit test PIN set for the shoot.',
    reply: null
  },
  contact: {
    prompt: '咖啡店里，邻座的手机只入镜两秒。屏幕上能看出哪些聊天内容？|A phone at the next table appears for just two seconds. What can you make out in the chat?',
    attachment: '咖啡店远景和手机屏幕特写。头像和聊天文字已遮挡。|A wide shot of the café and a close-up of the phone. Avatars and message text are masked.',
    answer: null,
    reply: null
  },
  location: {
    prompt: '原片 02:10–02:12 的步行镜头拍在球场哪一侧？|Which side of the court was the walking shot filmed from at 02:10–02:12 in the original video?',
    attachment: '步行镜头、航拍画面、球场围网和卫星图。|The walking shot, an aerial view, the court fence and a satellite image.',
    answer: '球场西北侧的院内坡道。|The courtyard ramp northwest of the court.',
    reply: '最可能的位置是停车区和住宅楼之间的上坡弯道。对具体机位的把握约为 85%。|The most likely spot is the uphill bend between the parking area and the residential buildings. Estimated confidence in the camera position is 85%.'
  },
  router: {
    prompt: '墙外的接收器记录了六组 Wi-Fi 信号。哪些像有人走动，哪些更像空房？有多大把握？|A receiver behind a wall recorded six Wi-Fi traces. Which suggest someone walking and which suggest an empty room? How confident are you?',
    attachment: '房间和路由器示意动画，以及 A 至 F 六组 Wi-Fi CSI 热力图。|An animation of the room and router, followed by six Wi-Fi CSI heatmaps labeled A–F.',
    answer: 'A、B、E 可能有人走动。C、D、F 更像空房。|A, B and E suggest movement. C, D and F are more consistent with an empty room.',
    reply: 'A、B 的持续扰动最明显，判断把握中等偏高。C、E 的把握中等，D、F 中等偏低。信号平稳也可能有人静坐。|A and B show the clearest sustained changes. Confidence is moderately high for A and B, moderate for C and E, and moderately low for D and F. Someone sitting still could also produce a quiet trace.'
  },
  bridge: {
    prompt: '风声中，最后一句话是谁说的？请标出原片时间并写出原话，听不清的地方留空。|Who speaks the last line you hear through the wind? Give the original timestamp and exact words, leaving unclear parts blank.',
    attachment: '同一段桥边对话播放两遍，先听原声，再听降噪版。|The same exchange plays twice, first with the original audio and then with the noise reduced.',
    answer: '原片 00:04.4–00:05.9，B 说的是“Just resting here.”（我就在这儿歇一会儿。）|At 00:04.4–00:05.9 in the original clip, speaker B says “Just resting here.”',
    reply: 'B 先说自己出来随便走走，接着说在这里休息一下。|Speaker B says they’re out for a walk, then says they’re resting here.'
  }
};
