// components/NodeTree.tsx

import { useState } from "react";
import {
  Alert,
  AlertButton,
  Pressable,
  Text,
  TextInput,
  View,
} from "react-native";
import { Card, Node } from "../types/models";
import {
  collectNodeSubtree,
  deleteNodesAndCards,
  mergeCardsIntoNode,
} from "../utils/nodeMutations";
import { undoManager } from "../utils/UndoManager";

function countCards(nodeId: string, cards: Card[]) {
  return cards.filter(c => c.nodeId === nodeId).length;
}

function withAlpha(hex: string, alpha: number) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

type NodeTreeProps = {
  nodes: Node[];
  cards: Card[];
  parentNodeId: string | null;
  selectedNodeId: string | null;
  readOnly?: boolean;
  onSelectNode: (id: string) => void;
  onAddNode: (title: string, parentNodeId: string | null) => void;
  onUpdate: (nodes: Node[], cards: Card[]) => void;
};

export default function NodeTree({
  nodes,
  cards,
  parentNodeId,
  selectedNodeId,
  readOnly = false,
  onSelectNode,
  onAddNode,
  onUpdate,
}: NodeTreeProps) {
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [newTitle, setNewTitle] = useState("");

  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameText, setRenameText] = useState("");

  const [mergeNodeId, setMergeNodeId] = useState<string | null>(null);
  const [mergeTargetId, setMergeTargetId] = useState("");

  const childNodes = nodes.filter(n => n.parentNodeId === parentNodeId);

  function toggleExpand(id: string) {
    setExpanded(prev => ({ ...prev, [id]: !prev[id] }));
  }

  function addNode() {
    if (readOnly || !newTitle.trim()) return;
    onAddNode(newTitle.trim(), parentNodeId);
    setNewTitle("");
  }

  function commitRename(nodeId: string) {
    if (readOnly) return;
    const next = renameText.trim();
    if (!next) return;

    const before = [...nodes];
    const after = nodes.map(n =>
      n.id === nodeId ? { ...n, title: next } : n
    );

    undoManager.execute({
      label: "Rename Folder",
      do: () => onUpdate(after, cards),
      undo: () => onUpdate(before, cards),
    });

    setRenamingId(null);
    setRenameText("");
  }

  function confirmDelete(nodeId: string) {
    if (readOnly) return;

    const subtree = collectNodeSubtree(nodes, nodeId);
    const beforeNodes = [...nodes];
    const beforeCards = [...cards];

    Alert.alert("Delete Folder", "What should happen to the cards inside?", [
      {
        text: "Delete Cards",
        style: "destructive",
        onPress: () => {
          const result = deleteNodesAndCards(nodes, cards, subtree);
          undoManager.execute({
            label: "Delete Folder (with cards)",
            do: () => onUpdate(result.nodes, result.cards),
            undo: () => onUpdate(beforeNodes, beforeCards),
          });
        },
      },
      {
        text: "Merge Cards",
        onPress: () => {
          setMergeNodeId(nodeId);
          setMergeTargetId("");
        },
      },
      { text: "Cancel", style: "cancel" },
    ]);
  }

  function commitMerge(nodeId: string) {
    if (readOnly || !mergeTargetId.trim()) return;

    const subtree = collectNodeSubtree(nodes, nodeId);
    const beforeNodes = [...nodes];
    const beforeCards = [...cards];

    const mergedCards = mergeCardsIntoNode(cards, subtree, mergeTargetId.trim());
    const remainingNodes = nodes.filter(n => !subtree.includes(n.id));

    undoManager.execute({
      label: "Delete Folder (merge cards)",
      do: () => onUpdate(remainingNodes, mergedCards),
      undo: () => onUpdate(beforeNodes, beforeCards),
    });

    setMergeNodeId(null);
    setMergeTargetId("");
  }

  function openActions(node: Node) {
    if (readOnly) {
      toggleExpand(node.id);
      return;
    }

    const buttons: AlertButton[] = [
      {
        text: expanded[node.id] ? "Collapse" : "Expand",
        onPress: () => toggleExpand(node.id),
      },
      {
        text: "Rename",
        onPress: () => {
          setRenamingId(node.id);
          setRenameText(node.title);
        },
      },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => confirmDelete(node.id),
      },
      { text: "Cancel", style: "cancel" },
    ];

    Alert.alert(node.title, "Folder actions", buttons);
  }

  return (
    <View style={{ marginLeft: parentNodeId ? 12 : 0 }}>
      {childNodes.map(node => {
        const isSelected = node.id === selectedNodeId;
        const isOpen = !!expanded[node.id];
        const cardCount = countCards(node.id, cards);

        const accentColor = "#111";

        return (
          <View key={node.id} style={{ marginBottom: 10 }}>
            <Pressable
              onPress={() => onSelectNode(node.id)}
              onLongPress={() => openActions(node)}
              style={{
                borderWidth: 1.5,
                borderColor: accentColor,
                borderRadius: 14,
                paddingVertical: 12,
                paddingHorizontal: 14,
                backgroundColor: isSelected
                  ? withAlpha(accentColor, 0.08)
                  : "#FFF",
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <View>
                <Text style={{ fontWeight: "800", color: "#000" }}>
                  {isOpen ? "▼ " : "▶︎ "}
                  {node.title}
                </Text>
                <Text style={{ fontSize: 12, color: "#666", marginTop: 2 }}>
                  {cardCount} card{cardCount === 1 ? "" : "s"}
                </Text>
              </View>

              <View
                style={{
                  minWidth: 28,
                  paddingHorizontal: 8,
                  paddingVertical: 4,
                  borderRadius: 999,
                  backgroundColor: withAlpha(accentColor, 0.12),
                  alignItems: "center",
                }}
              >
                <Text style={{ fontSize: 12, fontWeight: "800", color: "#000" }}>
                  {cardCount}
                </Text>
              </View>
            </Pressable>

            {isOpen && (
              <View style={{ marginTop: 8 }}>
                <NodeTree
                  nodes={nodes}
                  cards={cards}
                  parentNodeId={node.id}
                  selectedNodeId={selectedNodeId}
                  readOnly={readOnly}
                  onSelectNode={onSelectNode}
                  onAddNode={onAddNode}
                  onUpdate={onUpdate}
                />
              </View>
            )}
          </View>
        );
      })}

      {!readOnly && (
        <View style={{ marginTop: 12 }}>
          <TextInput
            placeholder="New folder"
            placeholderTextColor="#666"
            value={newTitle}
            onChangeText={setNewTitle}
            style={{
              borderWidth: 1,
              borderColor: "#111",
              padding: 10,
              borderRadius: 12,
              backgroundColor: "#FFF",
              color: "#000",
              marginBottom: 8,
            }}
          />

          <Pressable onPress={addNode}>
            <Text style={{ color: "blue", fontWeight: "900" }}>
              + Add Folder
            </Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}
