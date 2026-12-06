export const h3PromptExamples = [
    {
        "id": "wait",
        "title": "《等一下》· 双人对白与反应镜头",
        "source": "WAR-44 · 用户实际选片",
        "sourceUrl": "https://linear.app/xiangshushu/issue/WAR-44",
        "mode": "Ref2VA",
        "backend": "ComfyUI H3",
        "frames": 192,
        "size": "1024×576",
        "seed": 34001,
        "prompt": "subject_definitions:\n<Subject 1> is the woman in <Picture 1>, with short dark curly hair, a green knitted cardigan and a muted mauve shirt.\n<Subject 2> is the man in <Picture 2>, with short dark hair, a navy jacket and a light neutral shirt.\n<Subject 3> is the old Japanese courtyard in <Picture 3>, with a stepping-stone path, bamboo fence, pruned trees, stone lanterns and flowering shrubs.\nsummary: [Ref2VA] An eight-second two-shot encounter in <Subject 3>. <Subject 2> quietly calls to <Subject 1>, then a closer view holds her hesitant response.\nretention_analysis: Preserve the individual faces, hair and clothing of <Subject 1> and <Subject 2> from <Picture 1> and <Picture 2>, without their cafe backgrounds or seated poses. Preserve the courtyard layout and garden character from <Picture 3>, adapting the viewpoint to eye level. Both stand on the clear stone path rather than inside the shrubs. Maintain the same positions, facing directions, light and environment across the cut.\ndetailed_description:\n[Shot 1] A fixed eye-level medium two-shot from one side of the conversation axis, approximately 40mm. <Subject 2> stands on screen left facing right, and <Subject 1> stands on screen right facing left. Both faces and upper bodies are unobstructed; the plants remain around the path, not between their bodies and the camera. Soft natural daylight in <Subject 3>. They remain in place for a brief silence. At 00:01.000 <Subject 2> (S1) says softly, <d>[Chinese] 等一下。</d> His lips finish the complete sentence once, then close. Hold their facing positions in silence until the cut; she listens without speaking.\n[Shot 2] At 00:04.000, cut to a fixed eye-level head-and-shoulders close-up of <Subject 1> from the same side of the axis, approximately 48mm. <Subject 2> is outside the frame on her screen-left side. Maintain the same identity, clothes, position, courtyard and daylight. Her eyes stay directed screen left toward him. Over the remaining seconds, her initially calm expression subtly becomes hesitant; a small change in her brow and gaze, with her lips closed. No reply or footsteps. Hold the unresolved reaction.\noverall_soundscape: Quiet outdoor garden ambience, a faint rustle of leaves, and the man's single clear spoken line followed by silence. No other voices.\nnon_diegetic_music: N/A",
        "references": [
            {
                "url": "/h3-examples/wait-ref-1.png",
                "sha256": "0db06fb77dee17283b43addd4b1a22da179560be096d1711e2970995d3ad5957",
                "role": "女方外观"
            },
            {
                "url": "/h3-examples/wait-ref-2.png",
                "sha256": "d9ea2cfa7691f3c0352555e5635c8963e49031271a7bfa6787a4efb0d151d6e8",
                "role": "男方外观"
            },
            {
                "url": "/h3-examples/wait-ref-3.png",
                "sha256": "71c80efaf9737115dfea9af6572d2b1b78c0d5ac7ce717b8867ddbe6fca195c6",
                "role": "庭院环境"
            }
        ],
        "video": {
            "url": "/h3-examples/wait.mp4",
            "sha256": "36e5e2aaf0dc354715013c6d0a7fb19c544b79884d650971446514e0ea7f50eb"
        },
        "lesson": "通过独立主体定义、对话轴线、S1 说话者标签和明确切点组织双镜叙事。",
        "review": "用户已观看并选用。实际第二镜男方仍在左前景、犹豫偏弱、对白晚于计划；并非严格导演执行满分。"
    },
    {
        "id": "staff-continuity",
        "title": "单人持杖 · 连续动作与身份稳定",
        "source": "WAR-171 · T9d 连续性实验",
        "sourceUrl": "https://linear.app/xiangshushu/issue/WAR-171",
        "mode": "Ref2VA",
        "backend": "Tela H3 · 3 窗口",
        "frames": 345,
        "size": "1344×736",
        "seed": 31021,
        "prompt": "subject_definitions:\n<Subject 1> is the single character defined by <Picture 1>. Use <Picture 1> as the authoritative identity reference for the face, hair, clothing, body proportions and held staff. There is exactly one character and one staff in the entire shot.\n\nsummary:\n[reference generation] A single continuous full-body shot of <Subject 1> practicing controlled lateral footwork with the staff in a quiet light-gray training studio. Maintain the same person, the same staff and the same room from the first frame to the last.\n\nretention_analysis:\n<Subject 1> (appears in [Shot 1]): fully_preserved - One uninterrupted subject, fixed identity, outfit, hairstyle, body proportions and equipment. The subject remains visibly present at all times.\n\ndetailed_description:\n[Shot 1] dynv2. One locked-off wide full-body camera view, with generous empty space around the character and the staff. The single character is centered in a matte light-gray studio. Constant focal length, camera position, background geometry, lighting and contact shadow. The whole figure, including head, both feet and the entire staff, stays comfortably inside the frame throughout.\n\n<Subject 1> performs a continuous, measured training exercise: shift weight smoothly onto one foot, take a small sideways step, bring the other foot in, pause briefly in a balanced stance, then reverse direction. Repeat at a calm, even cadence. Each lateral excursion is less than one shoulder width. Keep the torso mostly facing the camera, the feet grounded between steps, and the staff held securely in the same hand and orientation. Subtle knee flexion, natural arm balance, small realistic braid and cloth motion. Each new movement flows directly from the previous body position and pose. At every moment the scene contains the same one complete character and the same single physical staff. The character never leaves the frame, is never hidden, and remains fully visible even while changing direction. No second person, duplicate body, afterimage, clone, teleportation, dissolve, cut, jump in pose, change of outfit, or camera movement. The exercise continues naturally to the final frame without a new entrance, exit, scene or action.\n\noverall_soundscape:\nContinuous quiet studio ambience with gentle alternating boot contacts and light fabric rustle synchronized to the movements. No speech and no music.\n\nnon_diegetic_music:\nN/A\n",
        "references": [
            {
                "url": "/h3-examples/staff-ref-1.png",
                "sha256": "34b46a4c60330e1a34edcaed84042503530dd272dc1f2b40a97d961cf2e9e6f9",
                "role": "人物与手持长杖"
            }
        ],
        "video": {
            "url": "/h3-examples/staff.mp4",
            "sha256": "100b5f7d7bc778d143dc3fbd049f9cc8e51fd86ba08323d214fd49d7a6394488"
        },
        "lesson": "固定主体数量、道具、全身构图和动作幅度，减少长视频人物消失或重复；dynv2 为原实验使用词，不是通用必需词。",
        "review": "29 张抽帧观察均为单人单杖，侧步较小；未完整人工审片及听审，不能保证瞬时异常或音频接缝。"
    }
];
