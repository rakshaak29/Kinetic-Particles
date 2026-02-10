import React, { useState, useRef, useEffect } from 'react';
import { Experience } from './components/Experience';
import { Interface } from './components/Interface';
import { ShapeType } from './types';
import { GoogleGenAI, LiveServerMessage, Modality, FunctionDeclaration, Type, Tool } from '@google/genai';

// --- Gemini Tool Definitions ---

const updateParticleSystemTool: FunctionDeclaration = {
  name: 'updateParticleSystem',
  description: 'Update the particle system parameters.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      shape: {
        type: Type.STRING,
        enum: Object.values(ShapeType),
        description: 'Shape of the cloud.'
      },
      color: {
        type: Type.STRING,
        description: 'Hex color.'
      },
      expansion: {
        type: Type.NUMBER,
        description: 'Size of object (0.5 to 3.0).'
      },
      scatter: {
        type: Type.NUMBER,
        description: 'Entropy Level. 0.0 = SOLID/PERFECT. 2.0 = BROKEN/EXPLODED.'
      },
      statusMessage: {
        type: Type.STRING,
        description: 'Short status (e.g. "MOTION: SCATTERING", "STILL: FORMING").'
      }
    },
    required: ['expansion', 'scatter', 'statusMessage'] 
  }
};

const tools: Tool[] = [{ functionDeclarations: [updateParticleSystemTool] }];

const App: React.FC = () => {
  // State
  const [shape, setShape] = useState<ShapeType>(ShapeType.SATURN);
  const [color, setColor] = useState<string>('#06b6d4');
  const [expansion, setExpansion] = useState<number>(1.0);
  const [scatter, setScatter] = useState<number>(0.0);
  const [status, setStatus] = useState<string>("Ready to Connect");
  const [isConnected, setIsConnected] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);

  // Refs
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(document.createElement('canvas'));
  const sessionRef = useRef<any>(null); // Keep track of session
  const streamIntervalRef = useRef<number | null>(null);

  // Gemini Setup
  const connectToGemini = async () => {
    try {
      console.log('connectToGemini called');
      // Read API key from Vite env first, fallback to process.env if present.
      // Cast import.meta.env to any to satisfy TS about custom Vite env vars.
      const importMetaEnv: any = (import.meta as any).env || {};
      // Support several common env names. Prefer Vite-prefixed keys so they are available in the browser.
      const keyNameUsed = importMetaEnv.VITE_GEMINI_API_KEY ? 'VITE_GEMINI_API_KEY'
        : importMetaEnv.VITE_API_KEY ? 'VITE_API_KEY'
        : (process.env && (process.env as any).GEMINI_API_KEY) ? 'GEMINI_API_KEY'
        : (process.env && (process.env as any).API_KEY) ? 'API_KEY'
        : null;
      const apiKey = keyNameUsed ? (keyNameUsed.startsWith('VITE') ? importMetaEnv[keyNameUsed] : (process.env as any)[keyNameUsed]) : null;
      if (!apiKey) {
        // Instead of blocking the UI, fall back to a local mock session so features can be tried locally.
        console.warn('API key missing — starting local demo mode');
        setStatus('No API key — running in local demo mode');
        startMockSession();
        return;
      }

      setStatus(`Connecting... (using ${keyNameUsed})`);
      const ai = new GoogleGenAI({ apiKey });
      
      // Get User Media
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({ 
          video: { 
              width: { ideal: 640 }, 
              height: { ideal: 480 }, 
              frameRate: { ideal: 30 } 
          }, 
          audio: true 
        });
      } catch (err: any) {
        console.error('getUserMedia failed', err);
        setStatus('Camera/Mic permission required');
        return;
      }
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }

      const sessionPromise = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-09-2025',
        config: {
          responseModalities: [Modality.AUDIO], 
          generationConfig: {
             temperature: 0.2,
             speechConfig: {
                voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } }
             }
          },
          systemInstruction: `
            You are a KINETIC VISUAL SYSTEM.
            
            **VISUAL LOGIC: MOTION = ENTROPY**
            
            1. **DETECT MOTION (High Energy):**
               - If you see **HANDS MOVING**, **WAVING**, **DANCING**, or **SHAKING**:
               -> **SCATTER** (Set scatter = 2.0).
               -> Status: "MOTION DETECTED: SCATTERING"
            
            2. **DETECT STILLNESS (Low Energy):**
               - If hands are **STILL**, **RESTING**, or **NOT VISIBLE**:
               -> **FORM** (Set scatter = 0.0).
               -> Status: "STILLNESS: FORMING"

            3. **EXPANSION:**
               - Hands far apart -> Expand (2.0).
               - Hands close/hidden -> Default (1.0).

            **BEHAVIOR:**
            - Be extremely reactive. As soon as movement starts, EXPLODE.
            - As soon as movement stops, REFORM.
            - Call the tool continuously to update the state.
          `,
          tools: tools,
        },
        callbacks: {
          onopen: () => {
            console.log('Gemini Live Connected');
            setIsConnected(true);
            setIsStreaming(true);
            setStatus("AI Connected. Analyzing Motion...");
            
            // Audio Streaming: create AudioContext (use default sampleRate for compatibility)
            const audioContext = new AudioContext();
            const source = audioContext.createMediaStreamSource(stream);
            const processor = audioContext.createScriptProcessor(4096, 1, 1);
            
            processor.onaudioprocess = (e) => {
              const inputData = e.inputBuffer.getChannelData(0);
              const pcmData = new Int16Array(inputData.length);
              for (let i = 0; i < inputData.length; i++) {
                pcmData[i] = Math.max(-1, Math.min(1, inputData[i])) * 32767;
              }
              const base64Audio = btoa(String.fromCharCode(...new Uint8Array(pcmData.buffer)));
              
              sessionPromise.then(session => {
                try {
                  session.sendRealtimeInput({
                    media: {
                      mimeType: 'audio/pcm;rate=16000',
                      data: base64Audio
                    }
                  });
                } catch (e) {
                  console.error('Failed to send audio frame', e);
                }
              }).catch((e) => console.warn('sessionPromise not ready for audio', e));
            };
            
            try {
              source.connect(processor);
              processor.connect(audioContext.destination);
            } catch (e) {
              console.warn('Audio node connection failed', e);
            }

            // Video Streaming
            startVideoStreaming(sessionPromise);
          },
          onmessage: (msg: LiveServerMessage) => {
            if (msg.toolCall) {
              msg.toolCall.functionCalls.forEach(fc => {
                if (fc.name === 'updateParticleSystem') {
                  const args = fc.args as any;
                  if (args.shape) setShape(args.shape as ShapeType);
                  if (args.color) setColor(args.color);
                  if (typeof args.expansion === 'number') setExpansion(args.expansion);
                  if (typeof args.scatter === 'number') setScatter(args.scatter);
                  if (args.statusMessage) setStatus(args.statusMessage);
                  
                  sessionPromise.then(session => {
                    session.sendToolResponse({
                      functionResponses: {
                        id: fc.id,
                        name: fc.name,
                        response: { result: 'ok' }
                      }
                    });
                  });
                }
              });
            }
            
            if (msg.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data) {
                playAudio(msg.serverContent.modelTurn.parts[0].inlineData.data);
            }
          },
          onclose: () => {
            console.log('Live session closed by server');
            setIsConnected(false);
            setIsStreaming(false);
            setStatus("Disconnected");
          },
          onerror: (err) => {
            console.error('Live session error', err);
            setIsConnected(false);
            setIsStreaming(false);
            setStatus("Error: " + (err?.message || String(err)));
            // attempt to close session if present
            if (sessionRef.current) {
              try { sessionRef.current.then((s: any) => { if (s && typeof s.close === 'function') s.close(); }); } catch(e){}
              sessionRef.current = null;
            }
          }
        }
      });

      sessionRef.current = sessionPromise;
      // If sessionPromise rejects, surface the reason and fall back to mock mode.
      sessionPromise.catch((e: any) => {
        console.error('sessionPromise rejected', e);
        setStatus('Connection failed: ' + (e?.message || String(e)));
        setIsConnected(false);
        setIsStreaming(false);
        console.warn('Falling back to local demo after session rejection');
        startMockSession();
      });

    } catch (error) {
      console.error('connectToGemini error', error);
      setStatus('Connection failed — entering local demo mode');
      startMockSession();
    }
  };

  // Local fallback demo session so the UI remains usable without Gemini.
  const startMockSession = () => {
    // If already connected, skip
    if (isConnected) return;
    setIsConnected(true);
    setIsStreaming(true);
    setStatus('Local demo: simulating motion analysis');

    // Simulate motion toggling between STILL and MOTION every 2s
    let toggle = false;
    if (streamIntervalRef.current) clearInterval(streamIntervalRef.current);
    streamIntervalRef.current = window.setInterval(() => {
      toggle = !toggle;
      if (toggle) {
        setScatter(2.0);
        setStatus('MOTION DETECTED: SCATTERING (demo)');
      } else {
        setScatter(0.0);
        setStatus('STILLNESS: FORMING (demo)');
      }
      setExpansion((prev) => Math.max(0.5, Math.min(2.0, prev + (Math.random() - 0.5) * 0.2)));
    }, 2000);
  };

  const disconnect = () => {
    if (streamIntervalRef.current) clearInterval(streamIntervalRef.current);
    if (videoRef.current && videoRef.current.srcObject) {
       (videoRef.current.srcObject as MediaStream).getTracks().forEach(track => track.stop());
    }
    // Try to close the live session if we have one.
    if (sessionRef.current) {
      try {
        sessionRef.current.then((s: any) => {
          if (s && typeof s.close === 'function') s.close();
        });
      } catch (e) {
        // ignore
      }
      sessionRef.current = null;
    }

    setIsConnected(false);
    setIsStreaming(false);
    setStatus("Disconnected");
  };

  const startVideoStreaming = (sessionPromise: Promise<any>) => {
    if (streamIntervalRef.current) clearInterval(streamIntervalRef.current);
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    
    // 200ms = 5 FPS. Slower rate = More stability, less latency buildup.
    streamIntervalRef.current = window.setInterval(() => {
        if (!videoRef.current || !ctx) return;
        
        // 480px width is a good balance for Gemini Vision
        const targetWidth = 480;
        const aspectRatio = videoRef.current.videoHeight / videoRef.current.videoWidth;
        canvas.width = targetWidth;
        canvas.height = targetWidth * aspectRatio;
        
        ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
        
        const base64 = canvas.toDataURL('image/jpeg', 0.6).split(',')[1];
        
        sessionPromise.then(session => {
            session.sendRealtimeInput({
                media: {
                  mimeType: 'image/jpeg',
                  data: base64
                }
            });
        });
    }, 200);
  };
  
  const audioCtxRef = useRef<AudioContext>(new AudioContext({ sampleRate: 24000 }));

  const playAudio = async (base64String: string) => {
    const ctx = audioCtxRef.current;
    const audioData = Uint8Array.from(atob(base64String), c => c.charCodeAt(0));
    const audioBuffer = await decodeAudioData(audioData, ctx);
    const source = ctx.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(ctx.destination);
    source.start(0);
  };

  const decodeAudioData = (data: Uint8Array, ctx: AudioContext): Promise<AudioBuffer> => {
      const float32 = new Float32Array(data.length / 2);
      const dataView = new DataView(data.buffer);
      for(let i=0; i<data.length/2; i++) {
        float32[i] = dataView.getInt16(i*2, true) / 32768.0;
      }
      const buffer = ctx.createBuffer(1, float32.length, 24000);
      buffer.getChannelData(0).set(float32);
      return Promise.resolve(buffer);
  };

  useEffect(() => {
      return () => {
          if (streamIntervalRef.current) clearInterval(streamIntervalRef.current);
      };
  }, []);

  return (
    <div className="relative w-full h-full bg-black overflow-hidden">
      <Experience 
        shape={shape} 
        color={color} 
        expansion={expansion} 
        scatter={scatter}
        rotationSpeed={0.2}
      />
      <Interface 
        shape={shape}
        setShape={setShape}
        color={color}
        setColor={setColor}
        expansion={expansion}
        setExpansion={setExpansion}
        isConnected={isConnected}
        isStreaming={isStreaming}
  onConnect={connectToGemini}
  onStartDemo={startMockSession}
        onDisconnect={disconnect}
        videoRef={videoRef}
        status={status}
      />
    </div>
  );
};

export default App;
