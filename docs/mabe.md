Because **“4K” is the marketing name**, while **2160p is the actual video resolution tier**.

They refer to the same practical thing in consumer video:

* **4K (UHD)** = **3840 × 2160**
* **2160p** = video with **2160 vertical pixels**

So in streaming/video logic:

* **720p** → 1280×720
* **1080p** → 1920×1080
* **1440p** → 2560×1440
* **2160p** → 3840×2160 (**this is what people call 4K**)

### Why it says `2160p` instead of `4K`

Because resolution ladders are usually labeled by **vertical height** (`720p`, `1080p`, `2160p`) for consistency.

So this:

```js
{ label: "2160p", width: 3840, height: 2160 }
```

is effectively:

```js
{ label: "4K", width: 3840, height: 2160 }
```

Same actual resolution, different naming convention.

### The small technical difference

There are actually **two “4K” standards**:

* **UHD / consumer 4K** = **3840×2160** ← what YouTube / Netflix / monitors use
* **DCI 4K / cinema 4K** = **4096×2160** ← what film production uses

For web video players, when people say **4K**, they almost always mean:

**3840×2160 = 2160p**
