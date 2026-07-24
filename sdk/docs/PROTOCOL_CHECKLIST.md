# 协议对照清单（单电机真机 / Chrome）

目标：在 Chrome 用 Web Bluetooth 控制 **Single Motor**。  
对照来源：[legoeducation 1.0.6](https://pypi.org/project/legoeducation/)、[Coral GATT 文档](https://github.com/afarago/robovibe-community/blob/master/docs/CORAL_BLE_CONNECTED_PROTOCOL.md)、真机抓包。

> 许可提醒：官方包为 **BUSL-1.1**。本清单只记录互操作所需的 UUID / opcode / 字段布局，不复制官方实现代码。

---

## A. GATT 表面（已对照官方包 ✅）

| 项 | 值 | 官方包 | Coral 文档 | 抓包确认 |
|----|-----|--------|------------|----------|
| Primary service | `0000fd02-0000-1000-8000-00805f9b34fb` | ✅ `basic_ble.py` | ✅ | ☐ |
| Write（发往设备） | `0000fd02-0001-1000-8000-00805f9b34fb` | ✅ | ✅ | ☐ |
| Notify（来自设备） | `0000fd02-0002-1000-8000-00805f9b34fb` | ✅ | ✅ | ☐ |
| 写模式 | `writeWithoutResponse`（`response=False`） | ✅ | ✅ 建议 | ☐ |
| Manufacturer ID | `0x0397`（LEGO） | ✅ | — | ☐ |

**结论：** 单电机与双电机共用同一套 `fd02` GATT。WebBluetooth 连接骨架可直接用这些 UUID。

---

## B. 连接引导（已对照官方包 ✅）

典型顺序：

1. 用户手势 → `requestDevice({ filters: [{ services: [fd02] }] })`
2. `gatt.connect()` → 取 write / notify → `startNotifications`
3. 写 **INFO_REQUEST**（opcode `0`，仅 1 字节）
4. 等 **INFO_RESPONSE**（opcode `1`）→ 读 RPC / 固件版本、`productGroupDevice`  
   - 线长 **17 字节**：`[1]` + 16 字节 body（`<BBHBBHBBHHH`）  
   - 官方包内部会先剥掉 opcode，再对 16 字节 body 做 `Deserialize`
5. 校验 RPC 版本（官方包期望 **(1, 0, 73)**；不匹配需升级固件或对齐客户端）
6. 再发业务命令（如 `motor_run_for_degrees`）

| `productGroupDevice` | 含义（官方常量） |
|----------------------|------------------|
| 512 | Single Motor |
| 513 | Double Motor |
| 514 | Color Sensor |
| 515 | Controller |

抓包时勾选：

- [ ] INFO_REQUEST / RESPONSE 字节与解析一致  
- [ ] 单电机 `productGroupDevice === 512`  
- [ ] RPC 版本与客户端一致  

---

## C. 单电机关键帧（已对照官方包 ✅）

Header：1 字节 opcode（`<B`）。

### `motor_run_for_degrees`（控真机最小闭环）

| | |
|--|--|
| Command opcode | **124** |
| Result opcode | **125** |
| 布局 | `[124][motorBitMask u8][degrees i32 LE][direction u8]`（共 7 字节） |

- Single Motor 默认 `motor=0` → `motorBitMask = 1 << 0 = **1**`  
- `direction`：`0` CW / `1` CCW / `2` shortest / `3` longest  

示例：顺时针转 180°  

```text
7c 01 b4 00 00 00 00
│  │  └─ degrees=180 (i32 LE)
│  └─ bitMask=1
└─ opcode=124
```

Result `125`：payload 含 `motorBitMask` + `status`（`0` = completed）。

### 其它单电机 opcode（待实现 Codec，可用抓包复核）

| 命令 | CMD | RESULT |
|------|-----|--------|
| motor_run | 122 | 123 |
| motor_run_for_degrees | 124 | 125 |
| motor_run_for_time | 126 | 127 |
| motor_run_to_absolute_position | 128 | 129 |
| motor_run_to_relative_position | 130 | 131 |

- [ ] 用官方 Python 发 `motor_run_for_degrees(180)`，nRF Connect / Wireshark 核对上表示例  
- [ ] 确认 `speed` 是否先发 `motor_set_speed` 再发 124（官方 `_send_motor_command_with_speed`）

---

## D. 与 Coral 文档的差异（重要）

| 项 | Coral 文档 | 官方包（以它为准） |
|----|------------|-------------------|
| 侧重点 | 双电机 `movement_*`（150/154/…） | 单电机 `motor_*`（122/124/…）+ 全套 |
| Program flow | 称 8 字节两个 `uint32` | **`[32][action u8]` 共 2 字节** |
| move-for-degrees | opcode **154**，无 motorBitMask | 单电机用 **124**，有 motorBitMask |
| GATT UUID | 与官方一致 | 一致 |

Coral 仍有用：浏览器连接时序、movement 家族、超时经验。  
**单电机请以官方 opcode 124 族为准。**

---

## E. 颜色常量差异（待核实 ☐）

教育文档 `constants.md` 与官方 `rpc_message` 的颜色编号不一致（例如 Azure）。  
Connection Card / `light_color` 上线前必须：

- [ ] 对照官方包实际过滤逻辑（含 `color_map`）  
- [ ] 真机卡片颜色过滤一次  

---

## F. 推荐抓包步骤

1. `pip install legoeducation==1.0.6`，固件用 Coding Canvas 升到匹配 RPC。  
2. 跑官方示例只做：`connect` → `motor_run_for_degrees(180)` → `disconnect`。  
3. 同时用 nRF Connect（或 Wireshark + BLE）记录：  
   - 写特征上的每一帧 hex  
   - 通知特征上的每一帧 hex  
4. 把 hex 填回本清单「抓包确认」列。  
5. 用同一电机在 Chrome demo 页发相同 hex，对比行为。

---

## G. 本仓库本步交付

| 交付物 | 路径 | 状态 |
|--------|------|------|
| 本对照清单 | `sdk/docs/PROTOCOL_CHECKLIST.md` | ✅ |
| UUID / opcode / 最小 Codec | `sdk/src/protocol/` | ✅ |
| WebBluetooth 连接骨架 | `sdk/src/transport/web-bluetooth.ts` | ✅ |
| Chrome demo 页 | `sdk/examples/chrome-single-motor.html` | ✅ |

**本步完成后能做什么：** Chrome 里完成配对、GATT、INFO 握手，并可尝试发送 `motor_run_for_degrees` 真帧。  
**仍依赖你本地：** 真机、用户点击授权、抓包复核、RPC 版本一致。
