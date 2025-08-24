// Index.tsx
import {
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  Alert,
  Modal,
  StatusBar,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import Checkbox from "expo-checkbox";
import { useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Audio } from "expo-av";
import { useTheme } from "./hooks/useTheme";

type ToDoType = {
  id: number;
  title: string;
  isDone: boolean;
  createdAt: string;
};

type FilterType = "new" | "old";

// ✅ Format date
const formatDate = (date: Date) => {
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = date.getFullYear();

  let hours = date.getHours();
  const minutes = String(date.getMinutes()).padStart(2, "0");
  const ampm = hours >= 12 ? "PM" : "AM";
  hours = hours % 12 || 12;

  return `${day}/${month}/${year} ${hours}:${minutes} ${ampm}`;
};

export default function Index() {
  const [todos, setTodos] = useState<ToDoType[]>([]);
  const [todoText, setTodoText] = useState("");
  const [todoInputHeight, setTodoInputHeight] = useState(60);
  const [searchQuery, setSearchQuery] = useState("");
  const [oldTodos, setOldTodos] = useState<ToDoType[]>([]);
  const [userName, setUserName] = useState("");
  const [showNameModal, setShowNameModal] = useState(false);
  const [tempName, setTempName] = useState("");

  // edit modal
  const [editTodo, setEditTodo] = useState<ToDoType | null>(null);
  const [editText, setEditText] = useState("");
  const [editInputHeight, setEditInputHeight] = useState(100);

  // ✅ filter
  const [filter, setFilter] = useState<FilterType>("new");

  // theme hook
  const { applied: colors, theme, changeTheme } = useTheme();

  // ✅ Load todos and username
  useEffect(() => {
    const loadData = async () => {
      const saved = await AsyncStorage.getItem("my-todo");
      if (saved) {
        setTodos(JSON.parse(saved));
        setOldTodos(JSON.parse(saved));
      }
      const savedName = await AsyncStorage.getItem("user-name");
      if (savedName) setUserName(savedName);
      else setShowNameModal(true);
    };
    loadData();
  }, []);

  // ✅ Save name
  const saveName = async () => {
    if (!tempName.trim()) return;
    setUserName(tempName.trim());
    await AsyncStorage.setItem("user-name", tempName.trim());
    setShowNameModal(false);
  };

  // ✅ Play sound
  const playSound = async (type: "add" | "delete" | "check") => {
    const soundFile =
      type === "add"
        ? require("./assets/sounds/notifysound.mp3")
        : type === "delete"
        ? require("./assets/sounds/deletesound.mp3")
        : require("./assets/sounds/checksound.mp3");
    const { sound } = await Audio.Sound.createAsync(soundFile);
    await sound.playAsync();
  };

  // ✅ Add todo
  const addTodo = async () => {
    if (!todoText.trim()) {
      Alert.alert("Oops!", "Please enter something to add");
      return;
    }
    const newTodo: ToDoType = {
      id: Date.now(),
      title: todoText.trim(),
      isDone: false,
      createdAt: formatDate(new Date()),
    };
    const updated = [...todos, newTodo];
    setTodos(updated);
    setOldTodos(updated);
    await AsyncStorage.setItem("my-todo", JSON.stringify(updated));
    setTodoText("");
    setTodoInputHeight(60);
    Keyboard.dismiss();
    playSound("add");
  };

  // ✅ Delete one todo
  const deleteTodo = async (id: number) => {
    const updated = todos.filter((todo) => todo.id !== id);
    setTodos(updated);
    setOldTodos(updated);
    await AsyncStorage.setItem("my-todo", JSON.stringify(updated));
    playSound("delete");
  };

  const confirmDelete = (id: number) => {
    Alert.alert("Delete Todo", "🚨 have you done this work ?", [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: () => deleteTodo(id) },
    ]);
  };

  // ✅ Delete all todos
  const deleteAllTodos = () => {
    Alert.alert("🚨 Delete All Todos", "Are you sure you want to erase all todos ?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete All",
        style: "destructive",
        onPress: async () => {
          setTodos([]);
          setOldTodos([]);
          await AsyncStorage.removeItem("my-todo");
          playSound("delete");
        },
      },
    ]);
  };

  // ✅ Toggle done
  const handleDone = async (id: number) => {
    const updated = todos.map((todo) =>
      todo.id === id ? { ...todo, isDone: !todo.isDone } : todo
    );
    setTodos(updated);
    setOldTodos(updated);
    await AsyncStorage.setItem("my-todo", JSON.stringify(updated));
    playSound("check");
  };

  // ✅ Save edited todo
  const saveEdit = async () => {
    if (!editText.trim() || !editTodo) return;
    const updated = todos.map((t) =>
      t.id === editTodo.id ? { ...t, title: editText.trim() } : t
    );
    setTodos(updated);
    setOldTodos(updated);
    await AsyncStorage.setItem("my-todo", JSON.stringify(updated));
    setEditTodo(null);
    setEditText("");
    setEditInputHeight(100);
  };

  // ✅ Search filter
  useEffect(() => {
    if (searchQuery === "") setTodos(oldTodos);
    else {
      setTodos(
        oldTodos.filter((todo) =>
          todo.title.toLowerCase().includes(searchQuery.toLowerCase())
        )
      );
    }
  }, [searchQuery]);

  // ✅ Sort todos based on filter
  const sortedTodos =
    filter === "new"
      ? [...todos].sort((a, b) => b.id - a.id)
      : [...todos].sort((a, b) => a.id - b.id);

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <StatusBar backgroundColor={colors.headerBg} barStyle="light-content" />

      {/* Username Modal */}
      <Modal visible={showNameModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalBox, { backgroundColor: colors.card }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>
              What's your name? ✨
            </Text>
            <TextInput
              placeholder="Enter your name"
              value={tempName}
              onChangeText={setTempName}
              style={[
                styles.modalInput,
                { borderColor: colors.border, color: colors.text },
              ]}
              placeholderTextColor={colors.subText}
            />
            <View style={{ flexDirection: "row", gap: 10, width: "100%" }}>
              <TouchableOpacity
                style={[styles.modalButton, { backgroundColor: colors.primary }]}
                onPress={() => setShowNameModal(false)}
              >
                <Text style={{ color: "#fff", fontWeight: "600" }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, { backgroundColor: colors.primary }]}
                onPress={saveName}
              >
                <Text style={{ color: "#fff", fontWeight: "600" }}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Edit Todo Modal */}
      <Modal visible={!!editTodo} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalBox, { backgroundColor: colors.card }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>
              Edit Todo ✏️
            </Text>
            <TextInput
              placeholder="Update todo text"
              value={editText}
              onChangeText={setEditText}
              multiline
              onContentSizeChange={(e) =>
                setEditInputHeight(Math.max(100, e.nativeEvent.contentSize.height))
              }
              style={[
                styles.modalInput,
                {
                  borderColor: colors.border,
                  color: colors.text,
                  height: editInputHeight,
                  textAlignVertical: "top",
                },
              ]}
              placeholderTextColor={colors.subText}
            />
            <View style={{ flexDirection: "row", gap: 10, width: "100%" }}>
              <TouchableOpacity
                style={[styles.modalButton, { backgroundColor: colors.primary }]}
                onPress={() => setEditTodo(null)}
              >
                <Text style={{ color: "#fff", fontWeight: "600" }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, { backgroundColor: colors.primary }]}
                onPress={saveEdit}
              >
                <Text style={{ color: "#fff", fontWeight: "600" }}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Header */}
      <View style={[styles.header, { backgroundColor: colors.headerBg }]}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.headline, { color: colors.headerText }]}>
            👋 Hello {userName || "Guest"}
          </Text>
          <Text style={[styles.subHeadline, { color: colors.subText }]}>
            Stay productive & motivated ✨
          </Text>
        </View>

        {/* Edit Name Button */}
        <TouchableOpacity
          style={[styles.editButton, { backgroundColor: colors.primary }]}
          onPress={() => {
            setTempName(userName);
            setShowNameModal(true);
          }}
        >
          <Ionicons name="pencil" size={20} color="#fff" />
        </TouchableOpacity>

        {/* Delete All Button */}
        {todos.length > 1 && (
          <TouchableOpacity
            style={[styles.editButton, { backgroundColor: "#dc2626" }]}
            onPress={deleteAllTodos}
          >
            <Ionicons name="trash-bin" size={20} color="#fff" />
          </TouchableOpacity>
        )}

        {/* Theme Switcher */}
        <TouchableOpacity
          style={[styles.editButton, { backgroundColor: colors.primary }]}
          onPress={() =>
            changeTheme(
              theme === "light" ? "dark" : theme === "dark" ? "system" : "light"
            )
          }
        >
          <Ionicons
            name={theme === "light" ? "sunny" : theme === "dark" ? "moon" : "desktop"}
            size={20}
            color="#fff"
          />
        </TouchableOpacity>
      </View>

      {/* Search + Filter Row */}
      <View style={{ flexDirection: "row", alignItems: "center", gap: 20  , marginBottom : 20 , marginTop : 10}}>
        {/* Search */}
        <View style={[styles.searchBar, { backgroundColor: colors.card, flex: 1 }]}>
          <Ionicons name="search" size={20} color={colors.subText} />
          <TextInput
            placeholder="Search todos..."
            value={searchQuery}
            onChangeText={setSearchQuery}
            style={[styles.searchInput, { color: colors.text }]}
            placeholderTextColor={colors.subText}
          />
        </View>

        {/* Filter Button */}
        <TouchableOpacity
          style={[styles.editButton, { backgroundColor: colors.primary }]}
          onPress={() => setFilter(filter === "new" ? "old" : "new")}
        >
          <Ionicons
            name={filter === "new" ? "arrow-down" : "arrow-up"}
            size={20}
            color="#fff"
          />
        </TouchableOpacity>
      </View>

      {/* Todos */}
      <FlatList
        data={sortedTodos}
        keyExtractor={(item) => item.id.toString()}
        renderItem={({ item }) => (
          <ToDoItem
            todo={item}
            deleteTodo={confirmDelete}
            handleDone={handleDone}
            colors={colors}
            onEdit={() => {
              setEditTodo(item);
              setEditText(item.title);
            }}
          />
        )}
        ListEmptyComponent={
          <Text
            style={{
              textAlign: "center",
              marginTop: 40,
              color: colors.subText,
            }}
          >
            No todos yet. Add some ✨
          </Text>
        }
        contentContainerStyle={{ paddingBottom: 100 }}
      />

      {/* Footer */}
      <KeyboardAvoidingView
        style={styles.footer}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <TextInput
          placeholder="Add a new todo"
          value={todoText}
          onChangeText={setTodoText}
          multiline
          onContentSizeChange={(e) =>
            setTodoInputHeight(Math.max(60, e.nativeEvent.contentSize.height))
          }
          style={[
            styles.newTodoInput,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
              color: colors.text,
              height: todoInputHeight,
              textAlignVertical: "top",
            },
          ]}
          placeholderTextColor={colors.subText}
        />
        <TouchableOpacity
          style={[styles.addButton, { backgroundColor: colors.primary }]}
          onPress={addTodo}
        >
          <Ionicons name="add" size={32} color={"#fff"} />
        </TouchableOpacity>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const ToDoItem = ({ todo, deleteTodo, handleDone, colors, onEdit }: any) => (
  <View
    style={[
      styles.todoCard,
      { backgroundColor: colors.card, borderColor: colors.border },
    ]}
  >
    <View style={{ flex: 1 }}>
      <View style={styles.todoInfo}>
        <Checkbox
          value={todo.isDone}
          onValueChange={() => handleDone(todo.id)}
          color={todo.isDone ? colors.primary : undefined}
        />
        <Text
          style={[
            styles.todoText,
            { color: colors.text },
            todo.isDone && {
              textDecorationLine: "line-through",
              color: colors.subText,
            },
          ]}
        >
          {todo.title}
        </Text>
      </View>
      <Text style={{ fontSize: 12, color: colors.subText, marginLeft: 28 }}>
        {todo.createdAt}
      </Text>
    </View>

    <View style={{ flexDirection: "row", gap: 12 }}>
      <TouchableOpacity onPress={onEdit}>
        <Ionicons name="create-outline" size={22} color={colors.primary} />
      </TouchableOpacity>
      <TouchableOpacity onPress={() => deleteTodo(todo.id)}>
        <Ionicons name="trash" size={22} color={"#dc2626"} />
      </TouchableOpacity>
    </View>
  </View>
);

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 20 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 16,
    padding: 16,
    borderRadius: 16,
  },
  headline: { fontSize: 20, fontWeight: "800" },
  subHeadline: { fontSize: 14, marginTop: 4 },
  editButton: { padding: 8, borderRadius: 5, marginLeft: 8 },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    borderRadius: 12,
  },
  searchInput: { flex: 1, height : 40,fontSize: 15 },
  todoCard: {
    flexDirection: "row",
    justifyContent: "space-between",
    padding: 14,
    borderRadius: 12,
    marginBottom: 14,
    borderWidth: 1,
  },
  todoInfo: { flexDirection: "row", gap: 10, alignItems: "center", flex: 1 },
  todoText: { fontSize: 16, flexShrink: 1 },
  footer: { flexDirection: "row", alignItems: "center", paddingVertical: 12 },
  newTodoInput: {
    flex: 1,
    padding: 14,
    borderRadius: 12,
    fontSize: 16,
    borderWidth: 1,
  },
  addButton: { padding: 12, borderRadius: 50, marginLeft: 14 },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalBox: {
    padding: 20,
    borderRadius: 12,
    width: "80%",
    alignItems: "center",
  },
  modalTitle: { fontSize: 18, fontWeight: "700", marginBottom: 12 },
  modalInput: {
    width: "100%",
    borderWidth: 1,
    borderRadius: 8,
    padding: 10,
    marginBottom: 12,
  },
  modalButton: { paddingVertical: 10, paddingHorizontal: 20, borderRadius: 8 },
});
