import type { Patch } from '../types'

const NODE_WIDTH = 150
const NODE_HEIGHT = 108

type PatchCanvasProps = {
  patch: Patch
  selectedNodeId: string
  onSelectNode: (nodeId: string) => void
}

function getBezierPath(
  source: { x: number; y: number },
  target: { x: number; y: number },
) {
  const startX = source.x + NODE_WIDTH
  const startY = source.y + NODE_HEIGHT / 2
  const endX = target.x
  const endY = target.y + NODE_HEIGHT / 2
  const delta = Math.max((endX - startX) * 0.5, 60)
  return `M ${startX} ${startY} C ${startX + delta} ${startY}, ${endX - delta} ${endY}, ${endX} ${endY}`
}

export function PatchCanvas({
  patch,
  selectedNodeId,
  onSelectNode,
}: PatchCanvasProps) {
  const nodeMap = new Map(patch.nodes.map((node) => [node.id, node]))

  return (
    <div className="patch-canvas">
      <div className="patch-layer">
        <svg className="patch-lines" viewBox="0 0 1000 540" preserveAspectRatio="none">
          {patch.connections.map((connection) => {
            const sourceNode = nodeMap.get(connection.sourceNodeId)
            const targetNode = nodeMap.get(connection.targetNodeId)

            if (!sourceNode || !targetNode) {
              return null
            }

            return (
              <path
                key={connection.id}
                d={getBezierPath(sourceNode.position, targetNode.position)}
                opacity={connection.enabled ? 1 : 0.25}
              />
            )
          })}
        </svg>

        {patch.nodes.map((node) => (
          <button
            key={node.id}
            className={`patch-node ${selectedNodeId === node.id ? 'selected' : ''}`}
            style={{
              left: node.position.x,
              top: node.position.y,
            }}
            onClick={() => onSelectNode(node.id)}
          >
            <strong>{node.label}</strong>
            <small>{node.description}</small>
            <footer>
              <span>{node.category}</span>
              <span>{Object.keys(node.params).length} params</span>
            </footer>
          </button>
        ))}
      </div>
    </div>
  )
}
