
import {
  Home, CalendarDays, Brain, Wallet, ListTodo,
  Settings, Bell, Plus, ArrowUpRight, Clock3,
  Sparkles, ChevronRight, Mic
} from "lucide-react";
import "./App.css";
import { parseVoiceCommand } from "./intentEngine";
import { createVoiceEngine } from "./voiceEngine";
import { useEffect, useRef, useState } from "react";
function App() {
  const [userName, setUserName] = useState(
  localStorage.getItem("voca-user") || ""
);

const [loginName, setLoginName] = useState("");

const handleLogin = (e: React.FormEvent) => {
  e.preventDefault();

  const name = loginName.trim();

  if (!name) return;

  localStorage.setItem("voca-user", name);
  setUserName(name);
};

const greeting = () => {
  const hour = new Date().getHours();

  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
};
  const [listening, setListening] = useState(false);
  const [voiceLevel, setVoiceLevel] = useState(0);
  const [memories, setMemories] = useState<string[]>(() => {
  const saved = localStorage.getItem("voca-memories");
  return saved ? JSON.parse(saved) : [];
});
const [listItems, setListItems] = useState<string[]>(() => {
  const saved = localStorage.getItem("voca-list");
  return saved ? JSON.parse(saved) : [];
});


const removeListItem = (index: number) => {
  const updated = listItems.filter((_, i) => i !== index);
  setListItems(updated);
  localStorage.setItem("voca-list", JSON.stringify(updated));
};
type Reminder = {
  id: number;
  text: string;
  dueAt: number | null;
};

const [reminders, setReminders] = useState<Reminder[]>(() => {
  const saved = JSON.parse(
    localStorage.getItem("voca-reminders") || "[]"
  );

  return saved.map((item: any) =>
    typeof item === "string"
      ? { id: Date.now() + Math.random(), text: item, dueAt: null }
      : item
  );
});

const addReminder = (text: string, dueAt: number | null = null) => {
  const updated = [
    ...reminders,
    { id: Date.now(), text, dueAt }
  ];

  setReminders(updated);
  localStorage.setItem("voca-reminders", JSON.stringify(updated));
};
const [tasks, setTasks] = useState<string[]>(() => {
  const saved = localStorage.getItem("voca-tasks");
  return saved ? JSON.parse(saved) : [];
});



const removeTask = (index: number) => {
  const updated = tasks.filter((_, i) => i !== index);
  setTasks(updated);
  localStorage.setItem("voca-tasks", JSON.stringify(updated));
};

const saveMemory = (note: string) => {
  const updated = [...memories, note];
  setMemories(updated);
  localStorage.setItem("voca-memories", JSON.stringify(updated));
};
const [heardText, setHeardText] = useState("");
const pendingItemRef = useRef<string | null>(null);
const notifiedRemindersRef = useRef<Set<number>>(new Set());
const [voiceReply, setVoiceReply] = useState("Tap the orb and talk to VOCA.");
useEffect(() => {
  if ("Notification" in window && Notification.permission === "default") {
    Notification.requestPermission();
  }

  const checkReminders = () => {
    const now = Date.now();

    reminders.forEach((reminder) => {
      if (
        reminder.dueAt !== null &&
        reminder.dueAt <= now &&
        !notifiedRemindersRef.current.has(reminder.id)
      ) {
        notifiedRemindersRef.current.add(reminder.id);

        if (
          "Notification" in window &&
          Notification.permission === "granted"
        ) {
          new Notification("VOCA Reminder", {
            body: reminder.text,
          });
        }

        setVoiceReply(`Reminder: ${reminder.text}`);
      }
    });
  };

  const timer = window.setInterval(checkReminders, 5000);

  return () => window.clearInterval(timer);
}, [reminders]);
const voiceEngine = useRef(
  createVoiceEngine(
 
(text) => {
  setHeardText(text);

  const command = text.toLowerCase().trim();
  const parsed = parseVoiceCommand(text);
  // ADD REMINDER
// ADD REMINDER
if (
  /\b(remind me|set a reminder|create a reminder)\b/i.test(text)
) {
  let reminder = text
    .replace(/^(please\s+)?(remind me to|remind me|set a reminder to|set a reminder|create a reminder to|create a reminder)\s*/i, "")
    .trim();

  let dueAt: number | null = null;

  // Example: in 10 minutes
  const inMatch = reminder.match(
    /\bin\s+(\d+)\s+(minutes?|mins?|hours?|hrs?)\b/i
  );

  if (inMatch) {
    const amount = Number(inMatch[1]);
    const unit = inMatch[2].toLowerCase();
    const multiplier = unit.startsWith("hour") || unit.startsWith("hr")
      ? 60 * 60 * 1000
      : 60 * 1000;

    dueAt = Date.now() + amount * multiplier;
    reminder = reminder.replace(inMatch[0], "").trim();
  }

  // Example: tomorrow at 9 AM
  const tomorrowMatch = reminder.match(
    /\btomorrow(?:\s+at\s+(\d{1,2})(?::(\d{2}))?\s*(am|pm))?/i
  );

  if (tomorrowMatch) {
    if (tomorrowMatch[1]) {
      let hour = Number(tomorrowMatch[1]);
      const minute = Number(tomorrowMatch[2] || 0);
      const period = tomorrowMatch[3].toLowerCase();

      if (hour < 1 || hour > 12 || minute > 59) {
        voiceEngine.current.speak("Please say a valid time.");
        return;
      }

      if (period === "pm" && hour !== 12) hour += 12;
      if (period === "am" && hour === 12) hour = 0;

      const date = new Date();
      date.setDate(date.getDate() + 1);
      date.setHours(hour, minute, 0, 0);
      dueAt = date.getTime();
    }

    reminder = reminder.replace(tomorrowMatch[0], "").trim();
  }

  if (!reminder) {
    voiceEngine.current.speak("What should I remind you about?");
    return;
  }

  addReminder(reminder, dueAt);

  const reply = dueAt
    ? `Reminder saved for ${new Date(dueAt).toLocaleString()}.`
    : `Reminder saved: ${reminder}.`;

  setVoiceReply(reply);
  voiceEngine.current.speak(reply);
  return;
}
  // HANDLE PENDING DESTINATION
if (pendingItemRef.current) {
 const destination = text.replace(/[.,!?]/g, "").trim().toLowerCase();
  const item = pendingItemRef.current;

  if (
    destination.includes("planner") ||
    destination.includes("task") ||
    destination.includes("to-do")
  ) {
    const saved: string[] = JSON.parse(
      localStorage.getItem("voca-tasks") || "[]"
    );
    const updated = [...saved, item];

    localStorage.setItem("voca-tasks", JSON.stringify(updated));
    setTasks(updated);
    pendingItemRef.current = null;

    setVoiceReply(`Added ${item} to your planner.`);
    voiceEngine.current.speak(`Added ${item} to your planner.`);
    return;
  }

  if (
    destination.includes("shopping") ||
    destination.includes("grocery") ||
    destination.includes("list")
  ) {
    const saved: string[] = JSON.parse(
      localStorage.getItem("voca-list") || "[]"
    );
    const updated = [...saved, item];

    localStorage.setItem("voca-list", JSON.stringify(updated));
    setListItems(updated);
    pendingItemRef.current = null;

    setVoiceReply(`Added ${item} to your list.`);
    voiceEngine.current.speak(`Added ${item} to your list.`);
    return;
  }

  voiceEngine.current.speak(
    "Please say Daily Planner or Shopping List."
  );
  return;
}
  const clean = (value: string) =>
    value.replace(/[.,!?]/g, "").trim().toLowerCase();
// ASK WHERE TO SAVE
if (parsed.intent === "ASK_DESTINATION") {
  if (!parsed.item) {
    voiceEngine.current.speak("What would you like me to add?");
    return;
  }

  pendingItemRef.current = parsed.item;

  setVoiceReply(
    `Where should I add ${parsed.item}? Daily Planner or Shopping List?`
  );

  voiceEngine.current.speak(
    `Where should I add ${parsed.item}? Say Daily Planner or Shopping List.`
  );
  return;
}
// RETRIEVE PLANNER TASKS
if (
  command.includes("what are my tasks") ||
  command.includes("show my tasks") ||
  command.includes("what is on my planner") ||
  command.includes("what's on my planner")
) {
  const saved: string[] = JSON.parse(
    localStorage.getItem("voca-tasks") || "[]"
  );

  const reply = saved.length
    ? `Your tasks are: ${saved.join(", ")}`
    : "Your planner is empty.";

  setVoiceReply(reply);
  voiceEngine.current.speak(reply);
  return;
}

// RETRIEVE SMART LIST
if (
  command.includes("show my list") ||
  command.includes("what is on my shopping list") ||
  command.includes("what's on my shopping list") ||
  command.includes("what do i need to buy")
) {
  const saved: string[] = JSON.parse(
    localStorage.getItem("voca-list") || "[]"
  );

  const reply = saved.length
    ? `Your list contains: ${saved.join(", ")}`
    : "Your list is empty.";

  setVoiceReply(reply);
  voiceEngine.current.speak(reply);
  return;
}

// RETRIEVE REMINDERS
if (
  command.includes("show my reminders") ||
  command.includes("what are my reminders") ||
  command.includes("any reminders")
) {
  const saved: Reminder[] = JSON.parse(
    localStorage.getItem("voca-reminders") || "[]"
  );

  const reply = saved.length
    ? `Your reminders are: ${saved.map((r) => r.text).join(", ")}`
    : "You have no reminders.";

  setVoiceReply(reply);
  voiceEngine.current.speak(reply);
  return;
}
// RETRIEVE MEMORY
if (
  command.includes("what did i ask you to remember") ||
  command.includes("what do you remember") ||
  command.includes("show my memories")
) {
  const saved: string[] = JSON.parse(
    localStorage.getItem("voca-memories") || "[]"
  );

  const reply = saved.length
    ? `Here is what I remember. ${saved.join(". ")}`
    : "You haven't saved any memories yet.";

  setVoiceReply(reply);
  voiceEngine.current.speak(reply);
  return;
}
  // SAVE MEMORY
  if (command.startsWith("remember")) {
    const note = text.replace(/^remember( that)?\s*/i, "").trim();

    if (note) {
      saveMemory(note);
      setVoiceReply(`Saved: ${note}`);
      voiceEngine.current.speak(`Saved: ${note}`);
    }
    return;
  }

  // DELETE MEMORY
  if (command.startsWith("forget")) {
    const note = clean(text.replace(/^forget( that)?\s*/i, ""));

    const updated = memories.filter(
      (memory) => clean(memory) !== note
    );

    setMemories(updated);
    localStorage.setItem("voca-memories", JSON.stringify(updated));

    voiceEngine.current.speak(
      updated.length < memories.length
        ? "Memory deleted."
        : "I couldn't find that memory."
    );
    return;
  }

 // DELETE PLANNER TASK
 
  // HANDLE PLANNER AND SMART LISTS
  if (
    parsed.intent === "DELETE_TASK" ||
    parsed.intent === "DELETE_LIST_ITEM"
  ) {
    const isTask = parsed.intent === "DELETE_TASK";
    const item = clean(parsed.item);

    if (!item) {
      voiceEngine.current.speak("What item should I remove?");
      return;
    }

    const storageKey = isTask ? "voca-tasks" : "voca-list";

    const savedItems: string[] = JSON.parse(
      localStorage.getItem(storageKey) || "[]"
    );

    const exactMatches = savedItems.filter(
      (saved) => clean(saved) === item
    );

    const matches = exactMatches.length > 0
      ? exactMatches
      : savedItems.filter(
          (saved) => clean(saved).includes(item)
        );

    if (matches.length === 0) {
      voiceEngine.current.speak(
        `I couldn't find ${item}.`
      );
      return;
    }

    if (matches.length > 1) {
      voiceEngine.current.speak(
        `I found multiple matching items. Please say the full name.`
      );
      return;
    }

    const updated = savedItems.filter(
      (saved) => saved !== matches[0]
    );

    localStorage.setItem(storageKey, JSON.stringify(updated));

    if (isTask) {
      setTasks(updated);
      voiceEngine.current.speak("Task removed from your planner.");
    } else {
      setListItems(updated);
      voiceEngine.current.speak("Item removed from your list.");
    }

    return;
  }

  if (
    parsed.intent === "ADD_TASK" ||
    parsed.intent === "ADD_LIST_ITEM"
  ) {
    const isTask = parsed.intent === "ADD_TASK";
    const item = parsed.item.trim();

    if (!item) {
      voiceEngine.current.speak("What would you like me to add?");
      return;
    }

    const storageKey = isTask ? "voca-tasks" : "voca-list";

    const savedItems: string[] = JSON.parse(
      localStorage.getItem(storageKey) || "[]"
    );

    const updated = [...savedItems, item];

    localStorage.setItem(storageKey, JSON.stringify(updated));

    if (isTask) {
      setTasks(updated);
      voiceEngine.current.speak(`Added ${item} to your planner.`);
    } else {
      setListItems(updated);
      voiceEngine.current.speak(`Added ${item} to your list.`);
    }

    return;
  }

  setVoiceReply(`I heard you say: ${text}`);
  voiceEngine.current.speak(`I heard you say: ${text}`);
},

    setListening,
    setVoiceLevel
  )
);
  if (!userName) {
  return (
    <div className="login-screen">
      <form className="login-card" onSubmit={handleLogin}>
        <div className="login-logo">V</div>
        <p className="eyebrow">YOUR WORLD, YOUR VOICE</p>
        <h1>Welcome to VOCA.</h1>
        <p>Your day, organised through your voice.</p>

        <input
          type="text"
          placeholder="What should we call you?"
          value={loginName}
          onChange={(e) => setLoginName(e.target.value)}
          required
        />

        <button type="submit">Enter VOCA <span>→</span></button>
        <small>Your personal space starts here.</small>
      </form>
    </div>
  );
}

return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">V</div>
          <span>VOCA</span>
        </div>

        <p className="nav-label">WORKSPACE</p>
        <nav>
          <a className="nav-item active"><Home /> Home</a>
          <a className="nav-item"><CalendarDays /> Planner</a>
          <a className="nav-item"><Brain /> Smart Memory</a>
          <a className="nav-item"><Wallet /> Expenses</a>
          <a className="nav-item"><ListTodo /> Smart Lists</a>
        </nav>

        <div className="sidebar-bottom">
          <a className="nav-item"><Settings /> Settings</a>
          <div className="profile">
            <div className="avatar">S</div>
            <div><strong>My Space</strong><small>Personal assistant</small></div>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="breadcrumb">Workspace <span>/</span> Home</div>
          <button className="notification"><Bell size={19} /><i /></button>
        </header>

        <section className="welcome">
          <div>
           <p className="eyebrow">
  {new Date().toLocaleDateString("en-US", {
    weekday: "long",
  }).toUpperCase()} · YOUR DAY STARTS HERE
</p>
            <h1>{greeting()}, {userName}.</h1>
            <p className="subheading">What would you like to get done today?</p>
          </div>
          <div className="date-pill"><CalendarDays size={16} /> Your personal space</div>
        </section>

        <section className="voice-panel">
          <div className="voice-copy">
            <span className="live-tag"><span /> YOUR VOICE, YOUR WORLD</span>
            <h2>Everything begins<br />with a conversation.</h2>
            <p>Speak naturally. I'll help you organise your day, remember what matters and get things done.</p>
            <div className="voice-hint">
  <Mic size={15} />
  {listening ? "Listening... speak now" : "Tap the orb to start talking"}
</div>

{heardText && (
  <div className="heard-text">
    <strong>You said:</strong> {heardText}
  </div>
)}
<div className="heard-text">
  <strong>VOCA:</strong> {voiceReply}
</div>
<div className="memory-section">
  <h3>My Smart Memory</h3>

  {memories.length === 0 ? (
    <p>No memories saved yet. Try saying "Remember that..."</p>
  ) : (
    memories.map((memory, index) => (
      <div className="memory-item" key={index}>
        <Brain size={16} />
        <span>{memory}</span>
      </div>
    ))
  )}
</div>
<div className="memory-section">
  <h3>My Smart Lists</h3>

  {listItems.length === 0 ? (
    <p>Your list is empty. Try saying "Add milk to my list."</p>
  ) : (
    listItems.map((item, index) => (
      <div className="memory-item" key={index}>
        <ListTodo size={16} />
        <span style={{ flex: 1 }}>{item}</span>
<button
  onClick={() => removeListItem(index)}
  style={{
    background: "transparent",
    border: "none",
    color: "#B7A9E8",
    cursor: "pointer"
  }}
>
  ×
</button>
      </div>
    ))
  )}
</div>
<div className="memory-section">
  <h3>My Daily Planner</h3>

  {tasks.length === 0 ? (
    <p>No tasks yet. Say "Add a task study DBMS."</p>
  ) : (
    tasks.map((task, index) => (
      <div className="memory-item" key={index}>
        <CalendarDays size={16} />
        <span style={{ flex: 1 }}>{task}</span>
<button
  onClick={() => removeTask(index)}
  style={{
    background: "transparent",
    border: "none",
    color: "#B7A9E8",
    cursor: "pointer"
  }}
>
  ×
</button>
      </div>
    ))
  )}
</div>
<div className="memory-section">
  <h3>My Reminders</h3>

  {reminders.length === 0 ? (
    <p>No reminders yet. Say "Remind me to submit my assignment."</p>
  ) : (
    <div className="memory-section">
  <h3>My Reminders</h3>

  {reminders.length === 0 ? (
    <p>No reminders yet. Say "Remind me to study DBMS."</p>
  ) : (
    reminders.map((reminder) => (
      <div className="memory-item" key={reminder.id}>
        <Bell size={16} />
        <span style={{ flex: 1 }}>
          {reminder.text}
          <small style={{ display: "block", opacity: 0.7 }}>
            {reminder.dueAt
              ? new Date(reminder.dueAt).toLocaleString()
              : "No time set"}
          </small>
        </span>

        <button
          onClick={() => {
            const updated = reminders.filter(
              (item) => item.id !== reminder.id
            );
            setReminders(updated);
            localStorage.setItem(
              "voca-reminders",
              JSON.stringify(updated)
            );
          }}
          style={{
            background: "transparent",
            border: "none",
            color: "#B7A9E8",
            cursor: "pointer"
          }}
        >
          ×
        </button>
      </div>
    ))
  )}
</div>
  )}
</div>
          </div>

          <div className="orb-area">
            <div className="orb-glow" />
           <button
  className={`orb ${listening ? "listening" : ""}`}
  aria-label="Start voice assistant"
  onClick={() => {
    if (listening) {
      voiceEngine.current.stopListening();
    } else {
      voiceEngine.current.startListening();
    }
  }}
>
  <div className="orb-wave">
<span style={{ height: `${8 + voiceLevel * 35}px` }}></span>
<span style={{ height: `${8 + voiceLevel * 22}px` }}></span>
<span style={{ height: `${8 + voiceLevel * 40}px` }}></span>
<span style={{ height: `${8 + voiceLevel * 28}px` }}></span>
<span style={{ height: `${8 + voiceLevel * 35}px` }}></span>
</div>
</button>
            <span className="orb-caption">TALK TO VOCA</span>
          </div>
          <div className="voice-decoration">VOCA · 01</div>
        </section>

        <section className="quick-actions">
          <div className="section-heading">
            <div><h3>Quick actions</h3><p>Get things done in a tap</p></div>
          </div>
          <div className="quick-grid">
          <button
  className="quick-card"
  onClick={() => {
    setVoiceReply("Tap the orb and say what you want to be reminded about.");
    voiceEngine.current.speak(
      "Tap the orb and say what you want to be reminded about."
    );
  }}
>
  <span className="quick-icon violet"><Plus /></span>
  <span>
    <strong>Add a reminder</strong>
    <small>Never miss a thing</small>
  </span>
  <ChevronRight />
</button>  
            <button className="quick-card"><span className="quick-icon teal"><Brain /></span><span><strong>Save a thought</strong><small>Keep it in memory</small></span><ChevronRight /></button>
            <button className="quick-card"><span className="quick-icon amber"><Wallet /></span><span><strong>Track an expense</strong><small>Stay on top of spending</small></span><ChevronRight /></button>
          </div>
        </section>

        <section className="modules-section">
          <div className="section-heading">
            <div><h3>Your space</h3><p>Everything you need, all in one place</p></div>
            <button className="view-all">View all <ArrowUpRight size={15} /></button>
          </div>
          <div className="module-grid">
            <div className="module-card"><div className="module-top"><span className="module-icon violet"><CalendarDays /></span><ArrowUpRight /></div><h4>Planner</h4><p>Tasks, schedules and reminders</p><div className="module-foot">Stay organised <ChevronRight /></div></div>
            <div className="module-card"><div className="module-top"><span className="module-icon teal"><Brain /></span><ArrowUpRight /></div><h4>Smart Memory</h4><p>Your thoughts, saved and searchable</p><div className="module-foot">Remember everything <ChevronRight /></div></div>
            <div className="module-card"><div className="module-top"><span className="module-icon amber"><Wallet /></span><ArrowUpRight /></div><h4>Expenses</h4><p>Understand where your money goes</p><div className="module-foot">Track your spending <ChevronRight /></div></div>
            <div className="module-card"><div className="module-top"><span className="module-icon pink"><ListTodo /></span><ArrowUpRight /></div><h4>Smart Lists</h4><p>Shopping, to-do and everything else</p><div className="module-foot">Keep it together <ChevronRight /></div></div>
          </div>
        </section>

        <section className="bottom-grid">
          <div className="bottom-card">
            <div className="section-heading"><div><h3>Today's schedule</h3><p>Your day at a glance</p></div><Clock3 /></div>
            <div className="empty-state">
  {tasks.length === 0 ? (
    <>
      <CalendarDays />
      <strong>Your day is clear</strong>
      <span>New plans will appear here.</span>
    </>
  ) : (
    <>
      <CalendarDays />
      <strong>Your planned tasks</strong>
      {tasks.slice(0, 5).map((task, index) => (
        <span key={index}>• {task}</span>
      ))}
    </>
  )}
</div>
          </div>
         <div className="bottom-card reminder-card">
  <Sparkles className="reminder-spark" />
  <h3>Upcoming reminders</h3>

  {reminders.length === 0 ? (
    <p>No upcoming reminders. Ask VOCA to remind you of something.</p>
  ) : (
    reminders
      .filter((reminder) => reminder.dueAt === null || reminder.dueAt > Date.now())
      .slice(0, 3)
      .map((reminder) => (
        <p key={reminder.id}>
          <strong>{reminder.text}</strong>
          {reminder.dueAt && (
            <small style={{ display: "block" }}>
              {new Date(reminder.dueAt).toLocaleString()}
            </small>
          )}
        </p>
      ))
  )}

  <span>ONE VOICE. MANY POSSIBILITIES.</span>
</div>
        </section>
      </main>
    </div>
  );
}

export default App;
