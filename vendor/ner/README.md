# NER 模型目录（本地，暂不入库）

把 ONNX 模型文件放在本目录，例如：

```
vendor/ner/
  manifest.json
  model.onnx
```

`manifest.json` 示例：

```json
{
  "engine": "onnx",
  "modelFile": "model.onnx",
  "note": "中文 NER，仅本机使用"
}
```

当前仓库 `.gitignore` 已忽略本目录下的模型文件；在确认模型与体积策略前，**不要**把 `.onnx` 提交到 git。

未放置模型时，引擎使用内置启发式 NER（公司后缀、称呼等），并与规则、词典叠用。
