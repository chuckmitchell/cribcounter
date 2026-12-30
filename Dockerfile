FROM nginx:alpine

RUN apk add --no-cache curl

COPY index.html style.css script.js /usr/share/nginx/html/
COPY nginx.conf /etc/nginx/conf.d/default.conf
