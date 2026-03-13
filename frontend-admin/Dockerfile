# 使用 nginx:alpine 作为基础镜像（支持 ARM 和 X86 架构）
FROM nginx:alpine

# 复制源码到 nginx html 目录
COPY src/ /usr/share/nginx/html/

# 复制 nginx 配置
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
