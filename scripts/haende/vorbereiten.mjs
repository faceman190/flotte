// Entpackt den Körper des Gesichts-Editors für Blender (Blender liest die gepackten Eckpunkte nicht): asset-src/neu/haende/gk.glb
import path from 'path';
import { fileURLToPath } from 'url';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dequantize } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
await MeshoptDecoder.ready; await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const d = await io.read(path.join(ROOT, 'asset-src', 'glb', 'gesicht', 'koerper.glb'));
await d.transform(dequantize()); for (const e of d.getRoot().listExtensionsUsed()) if (/meshopt|quantization/i.test(e.extensionName)) e.dispose();
await io.write(path.join(ROOT, 'asset-src', 'neu', 'haende', 'gk.glb'), d);
