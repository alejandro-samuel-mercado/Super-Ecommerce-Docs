---
layout: home

---

<script setup>
import { onMounted } from 'vue'
import { useRouter } from 'vitepress'

const { go } = useRouter()

onMounted(() => {
  const lang = navigator.language.split('-')[0]
  if (lang === 'es') {
    window.location.href = '/es/'
  } else {
    window.location.href = '/en/'
  }
})
</script>

# Welcome to Ecommerce Docs

Redirecting to your preferred language...
