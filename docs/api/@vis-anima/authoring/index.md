[Vis Anima API](../../README.md) / [@vis-anima/authoring](README.md) / index

# index

`@vis-anima/authoring`: builds and combines models. Imports layered PSD
files (one auto-meshed art mesh per layer, one part per group, pixels
packed into texture atlases), merges two models into one, and edits
meshes (adding, removing and moving vertices) without losing their keyforms.

```ts
import { importPsd, mergeModels, encodePng } from '@vis-anima/authoring';
const { model, textures, warnings } = await importPsd(psdBytes, { encode: encodePng });
```

Works on plain RGBA buffers and never touches the DOM, so it runs in
workers, Node and tests.

## References

### AddedVertex

Re-exports [AddedVertex](mesh-edit.md#addedvertex)

***

### addMeshVertex

Re-exports [addMeshVertex](mesh-edit.md#addmeshvertex)

***

### alphaMask

Re-exports [alphaMask](automesh.md#alphamask)

***

### AnyPixelData

Re-exports [AnyPixelData](image.md#anypixeldata)

***

### applyLayerMask

Re-exports [applyLayerMask](psd.md#applylayermask)

***

### ArtSize

Re-exports [ArtSize](mesh-edit.md#artsize)

***

### artToUvs

Re-exports [artToUvs](mesh-edit.md#arttouvs)

***

### Atlas

Re-exports [Atlas](atlas.md#atlas)

***

### atlasUvs

Re-exports [atlasUvs](atlas.md#atlasuvs)

***

### autoMesh

Re-exports [autoMesh](automesh.md#automesh)

***

### AutoMeshOptions

Re-exports [AutoMeshOptions](automesh.md#automeshoptions)

***

### barycentric

Re-exports [barycentric](mesh-edit.md#barycentric)

***

### BlendMapping

Re-exports [BlendMapping](psd.md#blendmapping)

***

### blitImage

Re-exports [blitImage](image.md#blitimage)

***

### buildAtlas

Re-exports [buildAtlas](atlas.md#buildatlas)

***

### compactMesh

Re-exports [compactMesh](automesh.md#compactmesh)

***

### contentBounds

Re-exports [contentBounds](image.md#contentbounds)

***

### convertPsdLayer

Re-exports [convertPsdLayer](psd.md#convertpsdlayer)

***

### crc32

Re-exports [crc32](image.md#crc32)

***

### createImage

Re-exports [createImage](image.md#createimage)

***

### cropImage

Re-exports [cropImage](image.md#cropimage)

***

### cutMesh

Re-exports [cutMesh](mesh-edit.md#cutmesh)

***

### CutResult

Re-exports [CutResult](mesh-edit.md#cutresult)

***

### decodePsd

Re-exports [decodePsd](psd.md#decodepsd)

***

### dilateMask

Re-exports [dilateMask](automesh.md#dilatemask)

***

### encodePng

Re-exports [encodePng](image.md#encodepng)

***

### EncodePngOptions

Re-exports [EncodePngOptions](image.md#encodepngoptions)

***

### GroupLayer

Re-exports [GroupLayer](psd.md#grouplayer)

***

### IdAllocator

Re-exports [IdAllocator](psd.md#idallocator)

***

### ImageEncoder

Re-exports [ImageEncoder](image.md#imageencoder)

***

### ImageLayer

Re-exports [ImageLayer](psd.md#imagelayer)

***

### importPsd

Re-exports [importPsd](psd.md#importpsd)

***

### ImportPsdOptions

Re-exports [ImportPsdOptions](psd.md#importpsdoptions)

***

### installPsdPixelHooks

Re-exports [installPsdPixelHooks](psd.md#installpsdpixelhooks)

***

### interpolate

Re-exports [interpolate](mesh-edit.md#interpolate)

***

### LARGEST\_ATLAS\_PAGE

Re-exports [LARGEST_ATLAS_PAGE](psd.md#largest_atlas_page)

***

### LayerDocument

Re-exports [LayerDocument](psd.md#layerdocument)

***

### LayerNode

Re-exports [LayerNode](psd.md#layernode)

***

### layersToModel

Re-exports [layersToModel](psd.md#layerstomodel)

***

### locatePoint

Re-exports [locatePoint](mesh-edit.md#locatepoint)

***

### Loop

Re-exports [Loop](automesh.md#loop)

***

### loopEdges

Re-exports [loopEdges](automesh.md#loopedges)

***

### loopsSelfIntersect

Re-exports [loopsSelfIntersect](automesh.md#loopsselfintersect)

***

### makeCrcTable

Re-exports [makeCrcTable](image.md#makecrctable)

***

### mapBlendMode

Re-exports [mapBlendMode](psd.md#mapblendmode)

***

### mapPoint

Re-exports [mapPoint](mesh-edit.md#mappoint)

***

### Mask

Re-exports [Mask](automesh.md#mask)

***

### MAX\_MESH\_VERTICES

Re-exports [MAX_MESH_VERTICES](mesh-edit.md#max_mesh_vertices)

***

### MaxRectsBin

Re-exports [MaxRectsBin](atlas.md#maxrectsbin)

***

### mergeBehaviour

Re-exports [mergeBehaviour](merge.md#mergebehaviour)

***

### MergeIdMap

Re-exports [MergeIdMap](merge.md#mergeidmap)

***

### mergeModels

Re-exports [mergeModels](merge.md#mergemodels)

***

### MergeOptions

Re-exports [MergeOptions](merge.md#mergeoptions)

***

### MergePlacement

Re-exports [MergePlacement](merge.md#mergeplacement)

***

### MergeResult

Re-exports [MergeResult](merge.md#mergeresult)

***

### MeshEditError

Re-exports [MeshEditError](mesh-edit.md#meshediterror)

***

### MeshGeometry

Re-exports [MeshGeometry](automesh.md#meshgeometry)

***

### meshIslands

Re-exports [meshIslands](mesh-edit.md#meshislands)

***

### MeshLocation

Re-exports [MeshLocation](mesh-edit.md#meshlocation)

***

### meshOutlines

Re-exports [meshOutlines](mesh-edit.md#meshoutlines)

***

### MeshPiece

Re-exports [MeshPiece](mesh-edit.md#meshpiece)

***

### MIN\_VERTEX\_SPACING

Re-exports [MIN_VERTEX_SPACING](mesh-edit.md#min_vertex_spacing)

***

### ModelSource

Re-exports [ModelSource](merge.md#modelsource)

***

### ModelTexture

Re-exports [ModelTexture](psd.md#modeltexture)

***

### moveMeshVertices

Re-exports [moveMeshVertices](mesh-edit.md#movemeshvertices)

***

### namespacedId

Re-exports [namespacedId](merge.md#namespacedid)

***

### nextPowerOfTwo

Re-exports [nextPowerOfTwo](atlas.md#nextpoweroftwo)

***

### outlineImage

Re-exports [outlineImage](automesh.md#outlineimage)

***

### PackOptions

Re-exports [PackOptions](atlas.md#packoptions)

***

### packRectangles

Re-exports [packRectangles](atlas.md#packrectangles)

***

### PackResult

Re-exports [PackResult](atlas.md#packresult)

***

### Placement

Re-exports [Placement](atlas.md#placement)

***

### pngChunk

Re-exports [pngChunk](image.md#pngchunk)

***

### Point

Re-exports [Point](image.md#point)

***

### pointInLoops

Re-exports [pointInLoops](automesh.md#pointinloops)

***

### pointSegmentDistance

Re-exports [pointSegmentDistance](automesh.md#pointsegmentdistance)

***

### PsdImportOptions

Re-exports [PsdImportOptions](psd.md#psdimportoptions)

***

### PsdImportResult

Re-exports [PsdImportResult](psd.md#psdimportresult)

***

### quadMesh

Re-exports [quadMesh](automesh.md#quadmesh)

***

### Rect

Re-exports [Rect](image.md#rect)

***

### rectContains

Re-exports [rectContains](atlas.md#rectcontains)

***

### rectsOverlap

Re-exports [rectsOverlap](atlas.md#rectsoverlap)

***

### remapGrid

Re-exports [remapGrid](merge.md#remapgrid)

***

### remeshArtMesh

Re-exports [remeshArtMesh](mesh-edit.md#remeshartmesh)

***

### removeDiagonalContacts

Re-exports [removeDiagonalContacts](automesh.md#removediagonalcontacts)

***

### removeMeshVertices

Re-exports [removeMeshVertices](mesh-edit.md#removemeshvertices)

***

### repackTextures

Re-exports [repackTextures](merge.md#repacktextures)

***

### resampleMesh

Re-exports [resampleMesh](mesh-edit.md#resamplemesh)

***

### RgbaImage

Re-exports [RgbaImage](image.md#rgbaimage)

***

### seamPairs

Re-exports [seamPairs](mesh-edit.md#seampairs)

***

### segmentsIntersect

Re-exports [segmentsIntersect](automesh.md#segmentsintersect)

***

### signedArea

Re-exports [signedArea](automesh.md#signedarea)

***

### simplifyLoop

Re-exports [simplifyLoop](automesh.md#simplifyloop)

***

### Size

Re-exports [Size](atlas.md#size-1)

***

### sliceMesh

Re-exports [sliceMesh](mesh-edit.md#slicemesh)

***

### SliceResult

Re-exports [SliceResult](mesh-edit.md#sliceresult)

***

### STANDARD\_PARAMETER\_IDS

Re-exports [STANDARD_PARAMETER_IDS](merge.md#standard_parameter_ids)

***

### subdivideLoop

Re-exports [subdivideLoop](automesh.md#subdivideloop)

***

### subMesh

Re-exports [subMesh](mesh-edit.md#submesh)

***

### TextureRegion

Re-exports [TextureRegion](merge.md#textureregion)

***

### toRgbaImage

Re-exports [toRgbaImage](image.md#torgbaimage)

***

### traceOutlines

Re-exports [traceOutlines](automesh.md#traceoutlines)

***

### transformPoints

Re-exports [transformPoints](merge.md#transformpoints)

***

### triangulateOutlines

Re-exports [triangulateOutlines](mesh-edit.md#triangulateoutlines)

***

### uniqueName

Re-exports [uniqueName](merge.md#uniquename)

***

### UnitTransform

Re-exports [UnitTransform](merge.md#unittransform)

***

### uvBounds

Re-exports [uvBounds](merge.md#uvbounds)

***

### uvsToArt

Re-exports [uvsToArt](mesh-edit.md#uvstoart)

***

### zlibStored

Re-exports [zlibStored](image.md#zlibstored)
