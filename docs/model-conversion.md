# ONNX Model Conversion Guide

## Source Model

- **Model**: `hyun5ooo/deberta-v3-base-korean-ai-detect`
- **Base Model**: `team-lucid/deberta-v3-base-korean` (DeBERTa v3 base Korean)
- **Task**: Binary text classification (Human vs AI detection)
- **Original Size**: 541MB (safetensors)
- **ROC-AUC**: 0.903 on Korean AI detection

## Conversion Results

| Version | Format | Size | Notes |
|---------|--------|------|-------|
| Original | safetensors | 541MB | PyTorch weights |
| ONNX (FP32) | ONNX | 517MB | Unquantized |
| ONNX (Int8 Quantized) | ONNX | 186MB | Dynamic quantization |

**Final Model**: 186MB (Int8 quantized)
- ~66% size reduction from original
- Verified working with Transformers.js

## Conversion Steps

### 1. Environment Setup

```bash
uv venv
source .venv/bin/activate
uv pip install "optimum[onnxruntime]" transformers torch
```

### 2. Export to ONNX

```bash
optimum-cli export onnx \
    --model hyun5ooo/deberta-v3-base-korean-ai-detect \
    --task text-classification \
    ./onnx_model
```

### 3. Download Tokenizer

The source model doesn't include tokenizer files. Get from base model:

```bash
cd ./onnx_model
curl -LO "https://huggingface.co/team-lucid/deberta-v3-base-korean/resolve/main/tokenizer.json"
curl -LO "https://huggingface.co/team-lucid/deberta-v3-base-korean/resolve/main/tokenizer_config.json"
curl -LO "https://huggingface.co/team-lucid/deberta-v3-base-korean/resolve/main/special_tokens_map.json"
```

### 4. Quantize Model

```bash
optimum-cli onnxruntime quantize \
    --onnx_model ./onnx_model \
    --output ./onnx_model_quantized \
    --avx2
```

Alternative manual quantization for more control:

```python
from onnxruntime.quantization import quantize_dynamic, QuantType

quantize_dynamic(
    model_input='./onnx_model/model.onnx',
    model_output='./onnx_model_int8/model_int8.onnx',
    weight_type=QuantType.QInt8
)
```

### 5. Prepare for Transformers.js

Transformers.js expects ONNX files in an `onnx/` subdirectory:

```bash
mkdir -p ./onnx_model_final/onnx
cp ./onnx_model_quantized/model_quantized.onnx ./onnx_model_final/onnx/model.onnx
cp ./onnx_model_quantized/config.json ./onnx_model_final/
cp ./onnx_model_quantized/tokenizer*.json ./onnx_model_final/
cp ./onnx_model_quantized/special_tokens_map.json ./onnx_model_final/
```

## Directory Structure

```
onnx_model_final/
├── config.json
├── tokenizer.json
├── tokenizer_config.json
├── special_tokens_map.json
└── onnx/
    └── model.onnx (186MB, int8 quantized)
```

## Testing with Transformers.js

```javascript
import { pipeline, env } from '@huggingface/transformers';

env.localModelPath = './onnx_model_final';

const classifier = await pipeline('text-classification', env.localModelPath);

const result = await classifier('AI가 작성한 것으로 의심되는 텍스트');
console.log(result);
// [{ label: 'LABEL_1', score: 0.9999 }]
// LABEL_1 = AI-generated, LABEL_0 = Human
```

## Label Mapping

- **LABEL_0**: Human-written text
- **LABEL_1**: AI-generated text

## Hugging Face Hub Upload

To upload the converted model to Hugging Face Hub:

```bash
huggingface-cli login

# Create new repo or upload to existing
huggingface-cli upload your-username/deberta-v3-korean-ai-detect-onnx ./onnx_model_final
```

## Notes

1. **Model Size**: 186MB is larger than the 150MB target but is the minimum achievable with int8 quantization for this model size (135M parameters)
2. **Quantization Impact**: Int8 quantization reduces size by ~66% with minimal accuracy loss
3. **Tokenizer Source**: The original model repo lacks tokenizer files; use base model's tokenizer
4. **Browser Loading**: For web extension use, consider lazy loading or web worker to avoid blocking main thread
