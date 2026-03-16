import { createApp } from 'vue'
import { 
  Button, 
  Tabbar, 
  TabbarItem,
  Cell,
  CellGroup,
  Popup,
  Slider,
  Toast,
  Dialog,
  Avatar,
  Tag,
  Empty,
  Divider,
  Notify,
  Card
} from 'vant'
import App from './App.vue'
import 'vant/lib/index.css'

const app = createApp(App)

app.use(Button)
app.use(Tabbar)
app.use(TabbarItem)
app.use(Cell)
app.use(CellGroup)
app.use(Popup)
app.use(Slider)
app.use(Toast)
app.use(Dialog)
app.use(Avatar)
app.use(Tag)
app.use(Empty)
app.use(Divider)
app.use(Notify)
app.use(Card)

app.mount('#app')
