import KeepCheck from './KeepCheck.vue';
import CopyPassage from './CopyPassage.vue';
import Handbook from './Handbook.vue';
import AppPath from './AppPath.vue';
import Layout from './Layout.vue';
import DefaultTheme from 'vitepress/theme';
import type { Theme } from 'vitepress';
import PromptBox from './PromptBox.vue';
import SdkSurfaces from './SdkSurfaces.vue';
import './style.css';

export default {
  extends: DefaultTheme,
  Layout,
  enhanceApp({ app }) {
    app.component('CopyPassage', CopyPassage);
    app.component('Handbook', Handbook);
    app.component('KeepCheck', KeepCheck);
    app.component('AppPath', AppPath);
    app.component('PromptBox', PromptBox);
    app.component('SdkSurfaces', SdkSurfaces);
  },
} satisfies Theme;
