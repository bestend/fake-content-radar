/**
 * Test script to verify ONNX model compatibility with Transformers.js
 * 
 * Usage: node scripts/test_onnx_model.js
 */

import { pipeline, env } from '@huggingface/transformers';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

env.allowRemoteModels = true;
env.localModelPath = path.join(__dirname, '../onnx_model_final');

async function testModel() {
    console.log('Testing ONNX model with Transformers.js...');
    console.log('Model path:', env.localModelPath);
    
    try {
        const classifier = await pipeline('text-classification', env.localModelPath, {
            local_files_only: false,
        });
        
        const testTexts = [
            '인공지능 기술의 발전으로 인해 우리 사회는 급격한 변화를 겪고 있습니다. 이러한 변화는 다양한 분야에서 새로운 가능성을 열어주고 있으며, 동시에 여러 가지 도전 과제도 제시하고 있습니다.',
            '오늘 날씨 진짜 좋다ㅋㅋ 친구들이랑 한강 가서 치맥할까 생각중임',
        ];
        
        for (const text of testTexts) {
            console.log('\n--- Test ---');
            console.log('Input:', text.substring(0, 50) + '...');
            const result = await classifier(text);
            console.log('Result:', result);
        }
        
        console.log('\n✅ Model test completed successfully!');
        return true;
    } catch (error) {
        console.error('❌ Model test failed:', error.message);
        console.error('Stack:', error.stack);
        return false;
    }
}

testModel();
