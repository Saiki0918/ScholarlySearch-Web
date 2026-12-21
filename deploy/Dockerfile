FROM nginx:alpine

#RUN apk add --no-cache nginx-mod-http-brotli
#
#RUN sed -i '1i load_module /usr/lib/nginx/modules/ngx_http_brotli_filter_module.so;' /etc/nginx/nginx.conf
#RUN sed -i '1i load_module /usr/lib/nginx/modules/ngx_http_brotli_static_module.so;' /etc/nginx/nginx.conf

# 设置时区
ENV TZ=Asia/Shanghai


# 安装 tzdata 并设置时区（关键）
RUN sed -i 's@dl-cdn.alpinelinux.org/alpine@mirrors.aliyun.com/alpine@g' /etc/apk/repositories
RUN apk add --no-cache tzdata \
    && ln -snf /usr/share/zoneinfo/$TZ /etc/localtime \
    && echo $TZ > /etc/timezone

# 删除旧的默认配置（可选）
RUN rm -f /etc/nginx/conf.d/default.conf
RUN rm -f /etc/nginx/nginx.conf

COPY upstream.ini /etc/nginx/conf.d/upstream.ini
COPY nginx.main.conf /etc/nginx/nginx.conf
# 复制自定义配置文件（确保你的文件名是 nginx.conf）
COPY nginx.conf /etc/nginx/conf.d/default.conf

# 复制前端构建文件
COPY dist/ /usr/share/nginx/html/

# 修改写入文件权限
RUN chown -R nginx:nginx \
    /usr/share/nginx/html \
    /var/cache/nginx \
    /var/run \
    /var/log/nginx

USER nginx

# ✅ 暴露的端口必须与 nginx.conf 中监听的端口一致
EXPOSE 8080