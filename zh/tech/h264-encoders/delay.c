// Count accepted inputs at each libx264 output. No muxer, no pacing.
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <libavcodec/avcodec.h>
#include <libavutil/opt.h>

static void check(int rc) {
    if (rc < 0) {
        fprintf(stderr, "%s\n", av_err2str(rc));
        exit(1);
    }
}

static void measure(int b, int pyramid, int la, int threads) {
    const AVCodec *codec = avcodec_find_encoder_by_name("libx264");
    AVCodecContext *c = avcodec_alloc_context3(codec);
    AVFrame *f = av_frame_alloc();
    AVPacket *p = av_packet_alloc();
    if (!codec || !c || !f || !p) exit(1);
    c->width = f->width = 640;
    c->height = f->height = 360;
    c->pix_fmt = f->format = AV_PIX_FMT_YUV420P;
    c->time_base = (AVRational){1, 30};
    c->framerate = (AVRational){30, 1};
    c->gop_size = 120;
    c->max_b_frames = b;
    c->thread_count = threads;
    c->bit_rate = c->rc_max_rate = 1000000;
    c->rc_buffer_size = 500000;
    char options[200];
    snprintf(options, sizeof options,
        "force-cfr=1:scenecut=0:b-adapt=0:b-pyramid=%s:mbtree=0:sync-lookahead=0:rc-lookahead=%d",
        pyramid ? "normal" : "none", la);
    check(av_opt_set(c->priv_data, "preset", "veryfast", 0));
    check(av_opt_set(c->priv_data, "x264-params", options, 0));
    check(avcodec_open2(c, codec, NULL));
    check(av_frame_get_buffer(f, 32));
    int count = 0;
    for (int i = 0; i <= 90; ++i) {
        if (i < 90) {
            check(av_frame_make_writable(f));
            for (int j = 0; j < 3; ++j)
                memset(f->data[j], j ? 128 : 16 + i, f->linesize[j] * (j ? 180 : 360));
            f->pts = i;
        }
        check(avcodec_send_frame(c, i == 90 ? NULL : f));
        for (;;) {
            int rc = avcodec_receive_packet(c, p);
            if (rc == (i == 90 ? AVERROR_EOF : AVERROR(EAGAIN))) break;
            check(rc);
            printf("%d,%d,%d,%d,%d,%d,%" PRId64 ",%" PRId64 "\n",
                   b, pyramid, la, threads, i, i == 90, p->pts, p->dts);
            ++count;
            av_packet_unref(p);
        }
    }
    if (count != 90) exit(1);
    av_packet_free(&p);
    av_frame_free(&f);
    avcodec_free_context(&c);
}

int main(void) {
    av_log_set_level(AV_LOG_WARNING);
    puts("bf,pyramid,lookahead,threads,input_index,drain,pts,dts");
    measure(0,0,0,1);
    measure(2,0,0,1);
    measure(2,1,0,1);
    measure(0,0,12,1);
    measure(2,0,12,1);
    measure(0,0,0,4);
    measure(2,0,12,4);
}
